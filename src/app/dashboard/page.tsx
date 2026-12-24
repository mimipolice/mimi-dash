import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { MyCards } from "@/components/cards/my-cards";
import css from "@/components/cards/cards.module.css";
import appConfig from "@/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: `${t("cards")} | ${appConfig.metadata.title}` };
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");
  const ads = appConfig.ads.filter((ad) => ad.isActive);
  const ad = ads[Math.floor(Math.random() * ads.length)];
  return (
    <MyCards userId={session.user.id}>
      {ad && (
        <p className={css.ad}>
          <span className="soft">{ad.title}</span>
          <a className="inline" href={ad.linkUrl} target="_blank" rel="noopener noreferrer sponsored">
            {ad.description}
          </a>
        </p>
      )}
    </MyCards>
  );
}
