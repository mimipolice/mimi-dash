import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NewsPreview } from "@/components/news/preview";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("news");
  return { title: t("preview"), robots: { index: false } };
}

export default async function AnnouncementPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  return <NewsPreview id={(await params).id} />;
}
