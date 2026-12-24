/**
 * Discord timestamp 格式轉換工具
 * 支援格式：<t:1234567890:F>
 * 
 * 格式類型：
 * - t: 短時間 (16:20)
 * - T: 長時間 (16:20:30)
 * - d: 短日期 (20/04/2021)
 * - D: 長日期 (20 April 2021)
 * - f: 短日期時間 (20 April 2021 16:20)
 * - F: 長日期時間 (Tuesday, 20 April 2021 16:20)
 * - R: 相對時間 (2 months ago)
 */

const DISCORD_TIMESTAMP_REGEX = /<t:(\d+)(?::([tTdDfFR]))?>/g;

const formatOptions: Record<string, Intl.DateTimeFormatOptions> = {
  t: { hour: "2-digit", minute: "2-digit" },
  T: { hour: "2-digit", minute: "2-digit", second: "2-digit" },
  d: { day: "2-digit", month: "2-digit", year: "numeric" },
  D: { day: "numeric", month: "long", year: "numeric" },
  f: {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  },
  F: {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  },
};

function formatRelativeTime(timestamp: number, locale: string, now: number): string {
  const seconds = timestamp - Math.floor(now / 1000);
  const size = Math.abs(seconds);
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [31536000, "year"],
    [2592000, "month"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ];
  const words = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const step = steps.find(([length]) => size >= length);
  return step ? words.format(Math.trunc(seconds / step[0]), step[1]) : words.format(0, "second");
}

export function parseDiscordTimestamp(text: string, locale = "en", now = Date.now()): string {
  return text.replace(DISCORD_TIMESTAMP_REGEX, (_match, stamp: string, format = "f") => {
    const seconds = Number(stamp);
    if (format === "R") return formatRelativeTime(seconds, locale, now);
    const date = new Date(seconds * 1000);
    if (Number.isNaN(date.getTime())) return _match;
    return date.toLocaleString(locale, { ...(formatOptions[format] || formatOptions.f), timeZone: "Asia/Taipei", hourCycle: "h23" });
  });
}
