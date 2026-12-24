import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DocsList } from "@/components/docs/docs-list";
import appConfig from "@/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("docs");
  return { title: `${t("title")} | ${appConfig.metadata.title}` };
}

export default function DocsIndexPage() {
  return <DocsList />;
}
