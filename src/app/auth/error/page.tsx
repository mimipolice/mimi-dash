import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SiteNav } from "@/components/nav/site-nav";
import css from "@/components/auth/auth.module.css";
import appConfig from "@/config";

const KINDS: Record<string, string> = {
  AccessDenied: "accessDenied",
  Configuration: "configuration",
  Verification: "verification",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("authError");
  return { title: `${t("default.title")} | ${appConfig.metadata.title}` };
}

export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const { error } = await searchParams;
  const code = Array.isArray(error) ? error[0] : error;
  const kind = (code && Object.hasOwn(KINDS, code) && KINDS[code]) || "default";
  const t = await getTranslations("authError");
  return (
    <>
      <SiteNav />
      <main id="content" className="page">
        <h1 className={css.huge}>{t(`${kind}.title`)}</h1>
        <p className={css.error}>{t(`${kind}.description`)}</p>
        <p className={`${css.error} soft`} style={{ margin: "8px 0 40px" }}>
          {t(`${kind}.suggestion`)}
        </p>
        <div className="row">
          <Link className="primary" href="/auth/login">
            {t("retry")}
          </Link>
          <Link className="glass" href="/">
            {t("home")}
          </Link>
        </div>
        {code && (
          <p className="soft" style={{ marginTop: 40 }}>
            {t("code", { code: code.slice(0, 60) })}
          </p>
        )}
      </main>
    </>
  );
}
