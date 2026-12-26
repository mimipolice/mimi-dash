import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bannerBody, bannerWrong, couponBody, couponWrong, unreadIn } from "../src/lib/admin-forms.ts";
import { parseAdmins } from "../src/lib/admins.ts";
import { lookThrough, project } from "../src/lib/camera.ts";
import { byRarity, CARD_FIELDS, fitCounts, layDeck, MAX_CARDS, placeNames, tierOf } from "../src/lib/deck.ts";
import { parseDiscordTimestamp } from "../src/lib/discord-timestamp.ts";
import { findDocs, type DocumentMetadata } from "../src/lib/docs.ts";
import { formatDay, formatNumber, formatShare, formatTime, idGroups, numberParts, toDate } from "../src/lib/format.ts";
import { errorSummary } from "../src/lib/error-summary.ts";
import { isAmount, isAnnouncementId, isBannerId, isDiscordId } from "../src/lib/input.ts";
import { countByDay, couponState, fromLocalField, sortRows, toLocalField } from "../src/lib/lists.ts";
import { pickLocale } from "../src/lib/locale.ts";
import { publicNews } from "../src/lib/news.ts";
import { checkTransfer, groupAmount, readAmount, transferTrouble } from "../src/lib/transfer.ts";

test("numbers stand in groups of three", () => {
  assert.deepEqual(numberParts(8204119), { negative: false, groups: ["8", "204", "119"], fraction: "" });
  assert.deepEqual(numberParts(999).groups, ["999"]);
  assert.deepEqual(numberParts(1000).groups, ["1", "000"]);
  assert.deepEqual(numberParts("-3000.50"), { negative: true, groups: ["3", "000"], fraction: "5" });
  assert.deepEqual(numberParts(0).groups, ["0"]);
  assert.equal(numberParts(-0.001).negative, false);
  for (const bad of [NaN, Infinity, "abc"]) assert.deepEqual(numberParts(bad).groups, ["0"]);
});

test("a Discord ID keeps every digit", () => {
  assert.deepEqual(idGroups("900000000000010137"), ["900", "000", "000", "000", "010", "137"]);
  assert.deepEqual(idGroups("1234567890123456789"), ["1", "234", "567", "890", "123", "456", "789"]);
  assert.deepEqual(idGroups("12"), ["12"]);
  assert.deepEqual(idGroups(""), [""]);
  assert.deepEqual(idGroups("not-an-id"), ["not-an-id"]);
});

test("numbers and shares inside a sentence", () => {
  assert.equal(formatNumber(1284), "1\u00a0284");
  assert.equal(formatNumber(-1284.129), "−1\u00a0284.13");
  assert.equal(formatNumber(23.84, 1), "23.8");
  assert.equal(formatNumber(0.055, 3), "0.055");
  assert.equal(formatNumber(0.004, 3), "0.004");
  assert.equal(formatShare(0.0101), "1.01%");
  assert.equal(formatShare(0), "0%");
  assert.equal(formatShare(1, 1), "100%");
});

test("days and times are those of Taipei", () => {
  const now = new Date("2026-12-24T12:00:00Z");
  assert.equal(formatDay("2026-12-23T17:00:00Z", "en", now), "December 24");
  assert.equal(formatDay("2025-01-02T00:00:00Z", "en", now), "January 2, 2025");
  assert.equal(formatTime("2026-12-23T17:05:00Z", "en", now), "December 24 01:05");
  assert.equal(formatTime("2026-12-23T16:00:00Z", "en", now), "December 24 00:00");
  for (const none of [null, undefined, "", "soon"]) {
    assert.equal(toDate(none), null);
    assert.equal(formatDay(none, "en", now), "");
    assert.equal(formatTime(none, "en", now), "");
  }
});

test("the language: the choice of the reader first, then the browser", () => {
  assert.equal(pickLocale("zh-cn", "en"), "zh-cn");
  assert.equal(pickLocale("ZH-TW"), "zh-tw");
  assert.equal(pickLocale("xx", "zh-HK,en;q=0.5"), "zh-tw");
  assert.equal(pickLocale(null, "fr,en;q=0.4,zh-CN;q=0.8"), "zh-cn");
  assert.equal(pickLocale(undefined, "zh-Hans-SG"), "zh-cn");
  assert.equal(pickLocale(undefined, "zh;q=0,en"), "en");
  assert.equal(pickLocale("../../secret", "de"), "en");
  assert.equal(pickLocale(), "en");
});

test("the deck: the rarest in front and highest, every card in it", () => {
  const deck = layDeck([
    { rarity: "C", count: 5 },
    { rarity: "EX", count: 2 },
    { rarity: "SR", count: 3 },
  ]);
  assert.deepEqual(deck.groups.map((g) => g.rarity), ["EX", "SR", "C"]);
  assert.equal(deck.total, 10);
  assert.equal(deck.cards.length, 10 * CARD_FIELDS);
  const xs = Array.from({ length: 10 }, (_, i) => deck.cards[i * CARD_FIELDS]);
  assert.deepEqual(xs, [...xs].sort((a, b) => a - b));
  assert.ok(deck.cards[1] > deck.cards[2 * CARD_FIELDS + 1]);
  assert.equal(deck.groups.at(-1)!.to, deck.length);
  assert.deepEqual([...layDeck([{ rarity: "R", count: 9 }]).cards], [...layDeck([{ rarity: "R", count: 9 }]).cards]);
});

test("the deck: nothing, odd values and very many cards", () => {
  assert.equal(layDeck([]).cards.length, 0);
  assert.equal(layDeck([{ rarity: "C", count: 0 }, { rarity: "R", count: NaN }]).groups.length, 0);
  const unknown = layDeck([{ rarity: "Unknown (9)", count: 1 }, { rarity: "C", count: 1 }]);
  assert.deepEqual(unknown.groups.map((g) => g.rarity), ["C", "Unknown (9)"]);
  assert.equal(tierOf("Unknown (9)"), 6);
  const huge = layDeck([{ rarity: "EX", count: 1 }, { rarity: "C", count: 90000 }]);
  assert.equal(huge.total, 90001);
  assert.ok(huge.cards.length / CARD_FIELDS <= MAX_CARDS + 1);
  assert.equal(huge.groups[0].to > huge.groups[0].from, true);
  assert.deepEqual(fitCounts([1, 0, 99], 10), [1, 0, 9]);
  assert.deepEqual(fitCounts([1, 2], 10), [1, 2]);
  assert.deepEqual(byRarity([{ rarity: "R" }, { rarity: "LR" }]).map((r) => r.rarity), ["LR", "R"]);
});

test("names over the deck: inside the window, none on top of another, no lone one", () => {
  const box = { width: 1440, right: 300, bottom: 200 };
  const name = (text: string, x: number, y = 500) => ({ text, x, y });
  const texts = (names: ReturnType<typeof name>[], on = box) => placeNames(names, on).map((n) => n.text);
  const all = [name("EX 5", 38), name("LR 13", 170), name("UR 41", 390)];
  const placed = placeNames(all, box);
  assert.deepEqual(placed.map((n) => n.text), ["EX 5", "LR 13", "UR 41"]);
  assert.ok(placed[0].x - ("EX 5".length * 5.6 + 6) >= 12);
  assert.equal(placed[1].x, 170);
  assert.ok(placeNames([...all, name("C 865", 1436)], box)[3].x < 1440 - 12 - 30);
  assert.deepEqual(texts([...all, name("SS 160", 400), name("SR 420", 200, 100), name("R 780", 2000)]), ["EX 5", "LR 13", "UR 41"]);
  assert.deepEqual(texts([name("EX 5", 38), name("LR 13", 60), name("UR 41", 90)], { ...box, width: 390 }), []);
  assert.deepEqual(texts([name("R 30", 38), name("C 61", 170)]), ["R 30", "C 61"]);
  assert.deepEqual(texts([]), []);
});

test("the camera puts what it looks at in the middle", () => {
  const m = lookThrough([0, 0, 100], [0, 0, 0], 30, 2);
  const middle = project(m, [0, 0, 0])!;
  assert.ok(Math.abs(middle.x - 0.5) < 1e-9 && Math.abs(middle.y - 0.5) < 1e-9);
  assert.ok(project(m, [10, 0, 0])!.x > 0.5);
  assert.ok(project(m, [0, 10, 0])!.y < 0.5);
  assert.equal(project(m, [0, 0, 200]), null);
});

test("sorting: numbers as numbers, empty values last both ways", () => {
  const rows = [{ v: "10" }, { v: null }, { v: "9" }, { v: "" }];
  assert.deepEqual(sortRows(rows, "v", 1).map((r) => r.v), ["9", "10", null, ""]);
  assert.deepEqual(sortRows(rows, "v", -1).map((r) => r.v), ["10", "9", null, ""]);
  assert.deepEqual(sortRows([{ v: "b" }, { v: "a" }], "v", 1).map((r) => r.v), ["a", "b"]);
  assert.deepEqual(sortRows([], "v" as never, 1), []);
});

test("use by day: every day once, the days of Taipei", () => {
  const now = new Date("2026-12-24T04:00:00Z");
  const days = countByDay(
    [
      { at: "2026-12-23T17:00:00Z", count: 3 },
      { at: "2026-12-24T01:00:00Z", count: 2 },
      { at: "2026-12-01T00:00:00Z", count: 9 },
      { at: "never", count: 1 },
      { at: "2026-12-24T01:00:00Z", count: NaN },
    ],
    7,
    now
  );
  assert.equal(days.length, 7);
  assert.deepEqual(days.at(-1), { day: "2026-12-24", count: 5 });
  assert.equal(days[0].day, "2026-12-18");
  assert.equal(days.slice(0, -1).reduce((a, b) => a + b.count, 0), 0);
});

test("the state of a code", () => {
  const code = { is_active: true, expires_at: null, usage_limit: "10", actual_used_count: "3" };
  const now = Date.parse("2026-12-24T00:00:00Z");
  assert.equal(couponState(code, now), "active");
  assert.equal(couponState({ ...code, is_active: false }, now), "off");
  assert.equal(couponState({ ...code, expires_at: "2026-12-24T00:00:00Z" }, now), "expired");
  assert.equal(couponState({ ...code, expires_at: "2026-12-24T00:00:01Z" }, now), "active");
  assert.equal(couponState({ ...code, actual_used_count: "10" }, now), "spent");
  assert.equal(couponState({ ...code, usage_limit: "0", actual_used_count: "10" }, now), "active");
});

const form = (fields: Record<string, string>) => (name: string) => fields[name] ?? "";

test("what the form of a code sends", () => {
  const all = { code: "CATS", reward_amount: "100", usage_limit: "5", expires_at: "2026-12-31T10:00" };
  assert.deepEqual(couponBody(form(all), true), { code: "CATS", reward_amount: "100", usage_limit: "5", expires_at: fromLocalField(all.expires_at), is_active: true });
  const open = JSON.parse(JSON.stringify(couponBody(form({ code: "CATS", reward_amount: "100" }), false)));
  assert.deepEqual(open, { code: "CATS", reward_amount: "100", is_active: false });
  assert.equal(couponState({ is_active: true, expires_at: null, usage_limit: null, actual_used_count: 400 }), "active");
});

/** A form as the browser gives it: what it cannot read is an empty text and badInput. */
const asTyped = (...bad: string[]) => unreadIn({ elements: { namedItem: (k: string) => ({ validity: { badInput: bad.includes(k) } }) } } as unknown as HTMLFormElement);

test("only an empty limit means any number of times", () => {
  const code = { code: "CATS", reward_amount: "100" };
  for (const usage_limit of ["", "1", "5", "1e2"]) assert.deepEqual(couponWrong(form({ ...code, usage_limit }), asTyped()), {}, usage_limit);
  // 10e and 5- arrive as an empty text
  assert.deepEqual(couponWrong(form(code), asTyped("usage_limit")), { usage_limit: "wholeNumber" });
  // the backend stores 0 as no limit
  for (const usage_limit of ["0", "-5", "1.5", "x"]) assert.deepEqual(couponWrong(form({ ...code, usage_limit }), asTyped()), { usage_limit: "wholeNumber" }, usage_limit);
  assert.deepEqual(couponWrong(form({}), asTyped()), { code: "required", reward_amount: "required" });
  assert.deepEqual(couponWrong(form({ code: "CATS" }), asTyped("reward_amount")), { reward_amount: "wholeNumber" });
});

test("only an empty time means none: a date alone is refused", () => {
  const time = "2026-12-31T10:00";
  const code = { code: "CATS", reward_amount: "100" };
  for (const expires_at of ["", time]) assert.deepEqual(couponWrong(form({ ...code, expires_at }), asTyped()), {});
  assert.deepEqual(couponWrong(form(code), asTyped("expires_at")), { expires_at: "dateAndTime" });
  // a browser without such a field sends what was typed
  assert.deepEqual(couponWrong(form({ ...code, expires_at: "tomorrow" }), asTyped()), { expires_at: "dateAndTime" });

  assert.deepEqual(bannerWrong(form({ title: "A" }), asTyped()), {});
  assert.deepEqual(bannerWrong(form({ title: "A", display_from: time, display_until: time }), asTyped()), {});
  for (const field of ["display_from", "display_until"]) assert.deepEqual(bannerWrong(form({ title: "A" }), asTyped(field)), { [field]: "dateAndTime" });
  assert.deepEqual(bannerWrong(form({ title: " " }), asTyped("display_until")), { title: "required", display_until: "dateAndTime" });
});

test("what the form of a banner sends: empty times and the short line, new and existing", () => {
  const sent = (existing: boolean, more = {}) => JSON.parse(JSON.stringify(bannerBody(form({ title: "A", short: "line", url: "", severity: "info", ...more }), existing)));
  assert.deepEqual(sent(false), { title: "A", shortDescription: "line", url: "", severity: "info" });
  assert.deepEqual(sent(true), { title: "A", short_description: "line", url: "", severity: "info", display_from: null, display_until: null });
  const from = "2026-12-31T10:00";
  for (const existing of [false, true]) assert.equal(sent(existing, { display_from: from }).display_from, fromLocalField(from));
});

test("time fields go there and back", () => {
  const iso = "2026-12-31T15:30:00.000Z";
  assert.equal(fromLocalField(toLocalField(iso)), iso);
  for (const none of [null, undefined, "", "x"]) assert.equal(toLocalField(none), "");
  assert.equal(fromLocalField(""), "");
  assert.equal(fromLocalField("x"), "");
});

test("only published news, the newest first", () => {
  const news = [{ published_at: "2026-12-01" }, { published_at: "2026-12-25" }, { published_at: "2026-12-20" }, { published_at: "?" }];
  const seen = (now: string) => publicNews(news, new Date(now)).map((n) => n.published_at);
  assert.deepEqual(seen("2026-12-24T00:00:00Z"), ["2026-12-20", "2026-12-01"]);
  assert.deepEqual(seen("2026-12-24T23:59:59+08:00"), ["2026-12-20", "2026-12-01"]);
  assert.deepEqual(seen("2026-12-25T00:00:00+08:00"), ["2026-12-25", "2026-12-20", "2026-12-01"]);
  assert.deepEqual(seen("2026-12-25T00:30:00+08:00"), ["2026-12-25", "2026-12-20", "2026-12-01"]);
  assert.deepEqual(publicNews([]), []);
});

test("Discord times in the text", () => {
  const now = Date.parse("2026-12-24T00:00:00Z");
  const at = now / 1000;
  assert.equal(parseDiscordTimestamp(`<t:${at + 7200}:R>`, "en", now), "in 2 hours");
  assert.equal(parseDiscordTimestamp(`<t:${at - 3 * 86400}:R>`, "zh-tw", now), "3 天前");
  assert.equal(parseDiscordTimestamp(`<t:${at}:R>`, "en", now), "now");
  assert.match(parseDiscordTimestamp(`<t:${at}:F>`, "en", now), /December 24, 2026.*08:00/);
  assert.equal(parseDiscordTimestamp("no time <t:x>", "en", now), "no time <t:x>");
});

test("the docs are found in both languages", () => {
  const doc = (title: string, titleEn: string) => ({ title, titleEn, description: "", descriptionEn: "", category: "rules" }) as DocumentMetadata;
  const docs = [doc("隱私權政策", "Privacy Policy"), doc("服務條款", "Terms")];
  assert.equal(findDocs(docs, " ").length, 2);
  assert.deepEqual(findDocs(docs, "PRIVACY").map((d) => d.title), ["隱私權政策"]);
  assert.equal(findDocs(docs, "條款").length, 1);
  assert.equal(findDocs(docs, "rules").length, 2);
  assert.equal(findDocs(docs, "zzz").length, 0);
});

test("transfers: what is wrong before and after sending", () => {
  assert.deepEqual(checkTransfer("900000000000000002", "5000"), {});
  assert.deepEqual(checkTransfer(" 90000000000000002 ", " 1 "), {});
  assert.deepEqual(checkTransfer("0900000000000000002", "0.5"), { to: "invalidRecipient", amount: "invalidAmount" });
  assert.deepEqual(checkTransfer("", ""), { to: "invalidRecipient", amount: "invalidAmount" });
  assert.deepEqual(checkTransfer("@someone", "-1"), { to: "invalidRecipient", amount: "invalidAmount" });
  assert.equal(transferTrouble("Insufficient balance for this"), "insufficientBalance");
  assert.equal(transferTrouble("Rate limit exceeded"), "rateLimitExceeded");
  assert.equal(transferTrouble(undefined), "transferFailed");
  assert.equal(transferTrouble("something new"), null);
  for (const said of ["Internal Server Error", "Internal server error", "Validation Error"]) assert.equal(transferTrouble(said), "transferFailed", said);
  assert.equal(transferTrouble("Invalid transfer amount"), "invalidAmount");
});

test("an amount can be typed the way the page shows it", () => {
  for (const [text, amount] of [["5000", 5000], ["5,000", 5000], ["5 000", 5000], [formatNumber(8204119), 8204119], ["\u2009 8\u202f204\u202f119 ", 8204119], ["５０００", 5000], ["１，０００", 1000], ["5 000,000", 5000000], ["007", 7]] as const) {
    assert.equal(readAmount(text), amount, text);
    assert.deepEqual(checkTransfer("900000000000000002", text), {}, text);
    assert.equal(groupAmount(text), formatNumber(amount), text);
  }
  for (const text of ["", " ", "abc", "0.5", "1,5", "1,00", ",5", "5,", "-5", "+5", "1e3", "0x10", "99999999999999999999"]) {
    assert.deepEqual(checkTransfer("900000000000000002", text), { amount: "invalidAmount" }, text);
    assert.equal(groupAmount(text), text);
  }
});

test("a Discord ID is written in one way only", () => {
  for (const id of ["58650211853035111", "900000000000000002", "1234567890123456789", "9223372036854775807"]) assert.equal(isDiscordId(id), true, id);
  const id = "900000000000000002";
  for (const no of ["", "0", "5865021185303511", `0${id}`, ` ${id}`, `${id} `, `${id}\n`, `+${id}`, `-${id}`, `${id}.0`, "0x0C7D713B49DA0002", "９０００００００００００００００００２",
    "9223372036854775808", "123456789012345678901", null, undefined, 900000000000000002, [id], { id }]) assert.equal(isDiscordId(no), false, JSON.stringify(no));
});

test("an amount is a whole number above zero", () => {
  for (const n of [1, 10, 5000, Number.MAX_SAFE_INTEGER]) assert.equal(isAmount(n), true, String(n));
  for (const n of [0, -1, 0.5, 10.01, NaN, Infinity, 2 ** 53, 1e300, "5", null, undefined, [5]]) assert.equal(isAmount(n), false, String(n));
});

test("the number of an announcement", () => {
  for (const id of ["1", "12", "999999999999999"]) assert.equal(isAnnouncementId(id), true, id);
  for (const id of ["", "0", "01", "-1", "1.5", "1e3", "abc", "12?x", "../12", "12/..", "%2e", "12\n", "1000000000000000"]) assert.equal(isAnnouncementId(id), false, JSON.stringify(id));
});

test("the id of a banner", () => {
  const id = "3f0e6b1a-9a51-4d57-8f0e-2b1f3f3c0001";
  for (const yes of [id, id.toUpperCase()]) assert.equal(isBannerId(yes), true, yes);
  for (const no of ["", "1", "..", `${id}/..`, `${id}\n`, ` ${id}`, id.slice(1), id.replaceAll("-", "")]) assert.equal(isBannerId(no), false, JSON.stringify(no));
});

test("admins: an entry needs its ID and its name", () => {
  const ids = (value?: string) => parseAdmins(value).map((admin) => admin.id);
  assert.deepEqual(ids("900000000000000001:first,900000000000000002:second"), ["900000000000000001", "900000000000000002"]);
  assert.deepEqual(ids(" 900000000000000001 : someone@example.invalid , 900000000000000002"), ["900000000000000001"]);
  for (const none of [undefined, "", ",", " , :x", "900000000000000001", "900000000000000001:", "900000000000000001: "]) assert.deepEqual(ids(none), []);
});

test("the log gets a summary without the request", () => {
  const failed = Object.assign(new Error("Request failed with status code 400"), {
    name: "AxiosError", code: "ERR_BAD_REQUEST", config: { headers: { Authorization: "Bearer hidden" } }, response: { status: 400, config: { headers: { Authorization: "Bearer hidden" } } },
  });
  assert.deepEqual(errorSummary(failed), { name: "AxiosError", message: "Request failed with status code 400", code: "ERR_BAD_REQUEST", status: 400 });
  assert.deepEqual(errorSummary(new TypeError("no")), { name: "TypeError", message: "no", code: undefined, status: undefined });
  for (const odd of [null, undefined, "text", { a: 1 }]) assert.deepEqual(errorSummary(odd), { message: "Unknown error" });
});

test("all three languages have the same strings, none empty", () => {
  const flat = (o: object, at = ""): string[] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? flat(v, `${at}${k}.`) : v ? [at + k] : [`${at}${k} is empty`]));
  const [tw, cn, en] = ["zh-tw", "zh-cn", "en"].map((l) =>
    flat(JSON.parse(readFileSync(new URL(`../src/dictionaries/${l}.json`, import.meta.url), "utf8"))).sort()
  );
  assert.deepEqual(cn, tw);
  assert.deepEqual(en, tw);
});
