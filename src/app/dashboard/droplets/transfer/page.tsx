import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Transfer } from "@/components/forms/transfer";
import appConfig from "@/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("transfer");
  return { title: `${t("title")} | ${appConfig.metadata.title}` };
}

export default function TransferPage() {
  return (
    <div className="page">
      <Transfer />
    </div>
  );
}
