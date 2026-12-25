import { dayKey, toDate } from "./format.ts";

/** An announcement has a day and no time: it is public from the first minute of that day in Taipei. */
export function isPublic(item: { published_at: string }, now = new Date()): boolean {
  const date = toDate(item.published_at);
  return !!date && dayKey(date) <= dayKey(now);
}

/** What readers may see: published already, the newest first. */
export function publicNews<T extends { published_at: string }>(items: T[], now = new Date()): T[] {
  const time = (a: T) => new Date(a.published_at).getTime();
  return items.filter((a) => isPublic(a, now)).sort((a, b) => time(b) - time(a));
}
