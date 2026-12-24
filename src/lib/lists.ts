/** Sorting and counting for the admin tables. */

export type Direction = 1 | -1;

/** Empty values stay at the end in both directions; numbers written as text sort as numbers. */
export function sortRows<T>(rows: T[], key: keyof T, direction: Direction): T[] {
  const empty = (v: unknown) => v === null || v === undefined || v === "";
  return [...rows].sort((a, b) => {
    const x = a[key];
    const y = b[key];
    if (empty(x) || empty(y)) return Number(empty(x)) - Number(empty(y));
    const nx = Number(x);
    const ny = Number(y);
    const order =
      Number.isFinite(nx) && Number.isFinite(ny)
        ? nx - ny
        : String(x).localeCompare(String(y), undefined, { numeric: true });
    return order * direction;
  });
}

export interface DayCount {
  /** 2026-12-24 */
  day: string;
  count: number;
}

const dayIn = (date: Date, zone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

/** One entry for each of the last `days` days, the oldest first, days without use included. */
export function countByDay(
  rows: { at: string; count: number }[],
  days: number,
  now = new Date(),
  zone = "Asia/Taipei"
): DayCount[] {
  const sums = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) sums.set(dayIn(new Date(now.getTime() - i * 86400000), zone), 0);
  for (const row of rows) {
    const date = new Date(row.at);
    if (Number.isNaN(date.getTime()) || !Number.isFinite(row.count)) continue;
    const day = dayIn(date, zone);
    if (sums.has(day)) sums.set(day, sums.get(day)! + row.count);
  }
  return [...sums].map(([day, count]) => ({ day, count }));
}

export type CouponState = "active" | "off" | "expired" | "spent";

export function couponState(
  coupon: { is_active: boolean; expires_at: string | null; usage_limit: string | number; actual_used_count: string | number },
  now = Date.now()
): CouponState {
  if (!coupon.is_active) return "off";
  const end = coupon.expires_at ? new Date(coupon.expires_at).getTime() : NaN;
  if (end <= now) return "expired";
  const limit = Number(coupon.usage_limit);
  if (limit > 0 && Number(coupon.actual_used_count) >= limit) return "spent";
  return "active";
}

/** The value of a datetime-local field for a stored time, in the reader's own zone. */
export function toLocalField(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

export function fromLocalField(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}
