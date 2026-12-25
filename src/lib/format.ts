/** Numbers, amounts and dates as the pages show them. */

export interface NumberParts {
  negative: boolean;
  /** the whole part in groups of three, read from the right */
  groups: string[];
  /** digits after the point, without trailing zeros */
  fraction: string;
}

export function numberParts(value: number | string, digits = 2): NumberParts {
  const n = Number(value);
  if (!Number.isFinite(n)) return { negative: false, groups: ["0"], fraction: "" };
  const [whole, rest = ""] = Math.abs(n).toFixed(digits).split(".");
  const groups: string[] = [];
  for (let end = whole.length; end > 0; end -= 3)
    groups.unshift(whole.slice(Math.max(0, end - 3), end));
  const fraction = rest.replace(/0+$/, "");
  const zero = groups.join("") === "0" && !fraction;
  return { negative: n < 0 && !zero, groups, fraction };
}

/** A Discord ID is too long for a number: the digits stay text, in groups of three from the right. */
export function idGroups(id: string): string[] {
  return /^\d+$/.test(id) ? id.split(/(?=(?:\d{3})+$)/) : [id];
}

/** 1 284 for use inside a sentence. */
export function formatNumber(value: number | string, digits = 2): string {
  const { negative, groups, fraction } = numberParts(value, digits);
  return (negative ? "−" : "") + groups.join("\u00a0") + (fraction && "." + fraction);
}

/** 0.0234 → 2.34% */
export function formatShare(share: number, digits = 2): string {
  return formatNumber(share * 100, digits) + "%";
}

export function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const ZONE = "Asia/Taipei";

/** 2026-12-24 */
export const dayKey = (date: Date, zone = ZONE) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

/** The year is left out while it is the current one. */
export function formatDay(value: string | null | undefined, locale: string, now = new Date()): string {
  const date = toDate(value);
  if (!date) return "";
  const year = (d: Date) => d.toLocaleDateString("en", { timeZone: ZONE, year: "numeric" });
  return new Intl.DateTimeFormat(locale, {
    timeZone: ZONE,
    month: "long",
    day: "numeric",
    ...(year(date) === year(now) ? {} : { year: "numeric" }),
  }).format(date);
}

export function formatTime(value: string | null | undefined, locale: string, now = new Date()): string {
  const date = toDate(value);
  if (!date) return "";
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, hour: "2-digit", minute: "2-digit" }).format(date);
  return `${formatDay(value, locale, now)} ${clock}`;
}
