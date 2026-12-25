import assert from "node:assert/strict";
import * as nodeModule from "node:module";
import { beforeEach, test } from "node:test";

type Resolve = (specifier: string, context: object, next: (specifier: string, context: object) => object) => object;
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { resolve: Resolve }) => void };

// The routes run as they are: only the login and the way to the backend are stand-ins.
const LOGIN = "data:text/javascript,export const auth = async () => globalThis.session ?? null";
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "@/auth") return { url: LOGIN, shortCircuit: true };
    if (specifier.startsWith("@/")) return next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    return next(specifier === "next/server" ? "next/server.js" : specifier, context);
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
