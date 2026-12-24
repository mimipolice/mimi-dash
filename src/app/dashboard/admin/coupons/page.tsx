import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CouponsAdmin } from "@/components/admin/coupons";
import appConfig from "@/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: `${t("coupons")} | ${appConfig.metadata.title}` };
}

export default function Page() {
  return <CouponsAdmin />;
}
