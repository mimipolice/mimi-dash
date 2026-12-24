import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NewsList } from "@/components/news/news-list";
import { NEWS_TITLE, SHARE_NEWS } from "@/lib/share";

export function generateMetadata(): Metadata {
  const description = "查看 Mimidactyl 的最新公告和更新資訊";
  return {
    title: NEWS_TITLE,
    description,
    openGraph: { title: NEWS_TITLE, description, type: "website", images: [SHARE_NEWS] },
    twitter: { card: "summary_large_image", title: NEWS_TITLE, description, images: [SHARE_NEWS] },
  };
}

export default async function AnnouncementsPage() {
  const t = await getTranslations("news");
  return (
    <>
      <h1 className="unseen">{t("title")}</h1>
      <NewsList home={NEWS_TITLE} />
    </>
  );
}
