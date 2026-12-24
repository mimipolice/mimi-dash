import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import appConfig from "@/config";
import "./globals.css";

const tc = Noto_Sans_TC({ variable: "--font-tc", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(appConfig.metadata.openGraph.url),
  title: appConfig.metadata.title,
  description: appConfig.metadata.description,
  openGraph: appConfig.metadata.openGraph,
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

const TAGS: Record<string, string> = { "zh-tw": "zh-TW", "zh-cn": "zh-CN", en: "en" };

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [locale, messages, t] = await Promise.all([getLocale(), getMessages(), getTranslations("common")]);
  return (
    <html lang={TAGS[locale]} className={tc.variable}>
      <body>
        <a className="unseen skip" href="#content">{t("skip")}</a>
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
