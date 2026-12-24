export const LOCALES = ["zh-tw", "zh-cn", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = {
  "zh-tw": "繁體中文",
  "zh-cn": "简体中文",
  en: "English",
};

export const LOCALE_COOKIE = "NEXT_LOCALE";

/** The language the reader chose, otherwise the first one of the browser that the site has. */
export function pickLocale(cookie?: string | null, acceptLanguage?: string | null): Locale {
  const chosen = cookie?.toLowerCase();
  if (LOCALES.includes(chosen as Locale)) return chosen as Locale;
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((part, order) => {
      const [tag, ...rest] = part.trim().toLowerCase().split(";");
      const q = rest.map((r) => r.trim()).find((r) => r.startsWith("q="));
      return { tag, order, weight: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter((l) => l.tag && l.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.order - b.order);
  for (const { tag } of wanted) {
    if (tag.startsWith("zh")) return /^zh-(cn|sg|hans)/.test(tag) ? "zh-cn" : "zh-tw";
    if (tag.startsWith("en")) return "en";
  }
  return "en";
}
