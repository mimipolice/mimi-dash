import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NewsAdmin } from "@/components/admin/news";
import appConfig from "@/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: `${t("news")} | ${appConfig.metadata.title}` };
}

export default function Page() {
  return <NewsAdmin />;
}
