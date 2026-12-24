import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Redeem } from "@/components/forms/redeem";
import appConfig from "@/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("redeem");
  return { title: `${t("title")} | ${appConfig.metadata.title}` };
}

export default function CouponsPage() {
  return (
    <div className="page">
      <Redeem />
    </div>
  );
}
