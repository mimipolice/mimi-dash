import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BannersAdmin } from "@/components/admin/banners";
import appConfig from "@/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: `${t("banners")} | ${appConfig.metadata.title}` };
}

export default function Page() {
  return <BannersAdmin />;
}
