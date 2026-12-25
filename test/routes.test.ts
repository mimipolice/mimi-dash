import assert from "node:assert/strict";
import * as nodeModule from "node:module";
import { beforeEach, test } from "node:test";
import axios from "axios";

type Resolve = (specifier: string, context: object, next: (specifier: string, context: object) => object) => object;
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { resolve: Resolve }) => void };

// The routes run as they are: only the login and the way to the backend are stand-ins.
const LOGIN = "data:text/javascript,export const auth = async () => globalThis.session ?? null";
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "@/auth") return { url: LOGIN, shortCircuit: true };
    if (specifier.startsWith("@/")) return next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    return next(/^next\/\w+$/.test(specifier) ? `${specifier}.js` : specifier, context);
  },
});

const ADMIN = "900000000000000001";
const BANNER = "3f0e6b1a-9a51-4d57-8f0e-2b1f3f3c0001";
Object.assign(process.env, { ADMINS: `${ADMIN}:admin`, BACKEND_API_URL: "http://backend.invalid", BACKEND_API_KEY: "invented" });
const world = globalThis as unknown as { session?: { user: { id: string } } };

let asked: string[] = [];

beforeEach(() => {
  asked = [];
  world.session = { user: { id: ADMIN } };
  globalThis.fetch = async (url, options) => {
    asked.push(`${options?.method ?? "GET"} ${url}`);
    return Response.json({ success: true, data: {} });
  };
});

type Handler = (request: never, context: never) => Promise<Response>;
const call = (handler: unknown, id: string, body?: object) =>
  (handler as Handler)(
    new Request("http://site.invalid/", body ? { method: "PUT", body: JSON.stringify(body) } : undefined) as never,
    { params: Promise.resolve({ id }) } as never
  );

const ODD = ["", "0", "-1", "abc", ".", "..", "../coupons", "1/../2", "1?x=1", "1#x", "%2e%2e"];

test("admin routes ask the backend only about a real id", async () => {
  const news = await import("../src/app/api/admin/announcements/[id]/route.ts");
  const banners = await import("../src/app/api/admin/banners/[id]/route.ts");
  const code = await import("../src/app/api/admin/coupons/[id]/route.ts");
  const usage = await import("../src/app/api/admin/coupons/[id]/usage/route.ts");
  const all: [unknown, string, string][] = [
    [news.GET, "12", "GET /api/admin/announcements/12"],
    [news.PUT, "12", "PUT /api/admin/announcements/12"],
    [news.DELETE, "12", "DELETE /api/admin/announcements/12"],
    [banners.GET, BANNER, `GET /api/admin/banners/${BANNER}`],
    [banners.PUT, BANNER, `PUT /api/admin/banners/${BANNER}`],
    [banners.DELETE, BANNER, `DELETE /api/admin/banners/${BANNER}`],
    [code.DELETE, "7", "DELETE /api/admin/coupons/7"],
    [usage.GET, "7", "GET /api/admin/coupons/7/usage"],
  ];
  for (const [handler, id, expected] of all) {
    assert.equal((await call(handler, id, expected.startsWith("PUT") ? {} : undefined)).status, 200, expected);
    assert.deepEqual(asked.splice(0), [expected.replace(" ", " http://backend.invalid")]);
    for (const odd of ODD) assert.equal((await call(handler, odd, {})).status, 404, `${expected} ${odd}`);
    world.session = { user: { id: "900000000000000002" } };
    assert.equal((await call(handler, id)).status, 401, expected);
    world.session = { user: { id: ADMIN } };
    assert.deepEqual(asked, []);
  }
});

/** The backend, as axios sees it. */
function backend(status: number, data: unknown) {
  axios.defaults.adapter = async (config) => {
    const response = { status, statusText: "", data, headers: {}, config, request: {} };
    if (status < 400) return response as never;
    throw new axios.AxiosError(`Request failed with status code ${status}`, "ERR_BAD_RESPONSE", config, {}, response as never);
  };
}

const post = (body: object) => new Request("http://site.invalid/", { method: "POST", body: JSON.stringify(body) }) as never;
const PAGE = "<html><body>gateway at backend.invalid:3001</body></html>";

test("only the backend's own answers go to the reader", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const { POST: transfer } = await import("../src/app/api/transfer/route.ts");
  const { POST: redeem } = await import("../src/app/api/redeem/route.ts");
  const { GET: userinfo } = await import("../src/app/api/userinfo/route.ts");
  const sent = { to: "900000000000000002", coins: 5 };
  backend(502, PAGE);
  for (const response of [await transfer(post(sent)), await redeem(post({ code: "A" })), await userinfo(post({}))]) {
    assert.equal(response.status, 502);
    assert.doesNotMatch(await response.text(), /gateway|backend\.invalid/);
  }
  backend(400, { message: "Coupon has expired" });
  assert.deepEqual(await (await redeem(post({ code: "A" }))).json(), { message: "Coupon has expired" });
  assert.deepEqual(await (await transfer(post(sent))).json(), { message: "Coupon has expired" });
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map((c) => c.arguments)), /invented|gateway/);
});

test("redeeming leaves neither the code nor the reader in the log", async (t) => {
  const lines: unknown[] = [];
  for (const level of ["log", "info", "warn", "error"] as const) t.mock.method(console, level, (...all: unknown[]) => lines.push(all));
  const { POST: redeem } = await import("../src/app/api/redeem/route.ts");
  backend(200, { message: "ok", reward_amount: 5 });
  assert.equal((await redeem(post({ code: "SECRET-CODE" }))).status, 200);
  backend(404, { message: "Coupon not found" });
  assert.equal((await redeem(post({ code: "SECRET-CODE" }))).status, 404);
  assert.doesNotMatch(JSON.stringify(lines), new RegExp(`SECRET-CODE|${ADMIN}|invented`));
});

test("the login asks Discord only for the profile and drops the address in older sessions", async () => {
  Object.assign(process.env, { AUTH_SECRET: "invented-secret-for-this-test-only", AUTH_TRUST_HOST: "true", AUTH_DISCORD_ID: "1", AUTH_DISCORD_SECRET: "x" });
  const { handlers } = await import("../src/auth.ts");
  const { NextRequest } = await import("next/server");
  const { encode } = await import("next-auth/jwt");
  const get = (path: string, cookie = "") => handlers.GET(new NextRequest(`http://site.invalid/api/auth/${path}`, { headers: { cookie } }));

  const salt = "authjs.session-token";
  const token = { id: ADMIN, name: "someone", email: "someone@example.invalid" };
  const session = await get("session", `${salt}=${await encode({ token, secret: process.env.AUTH_SECRET!, salt })}`);
  assert.deepEqual((await session.json()).user, { id: ADMIN, name: "someone" });

  const csrf = await get("csrf");
  const { csrfToken } = await csrf.json();
  const start = await handlers.POST(
    new NextRequest("http://site.invalid/api/auth/signin/discord", {
      method: "POST",
      headers: { cookie: csrf.headers.getSetCookie().map((c: string) => c.split(";")[0]).join("; "), "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ csrfToken }),
    })
  );
  const to = new URL(start.headers.get("location")!);
  assert.equal(to.host, "discord.com");
  assert.equal(to.searchParams.get("scope"), "identify");
});

test("someone the bot does not know yet has a balance of 0, a real failure stays one", async (t) => {
  t.mock.method(console, "error", () => {});
  const { GET: userinfo } = await import("../src/app/api/userinfo/route.ts");
  backend(404, { message: "User not found" });
  const none = await userinfo(post({}));
  assert.equal(none.status, 200);
  assert.deepEqual(await none.json(), { balance: 0 });
  for (const [status, message] of [[404, "Route GET:/api/userinfo not found"], [500, "Internal Server Error"]] as const) {
    backend(status, { message });
    assert.equal((await userinfo(post({}))).status, status);
  }
});
