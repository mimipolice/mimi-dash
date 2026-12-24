/** What readers may see: published already, the newest first. */
export function publicNews<T extends { published_at: string }>(items: T[], now = Date.now()): T[] {
  const time = (a: T) => new Date(a.published_at).getTime();
  return items.filter((a) => time(a) <= now).sort((a, b) => time(b) - time(a));
}
