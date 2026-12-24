import Link from "next/link";
import { getTranslations } from "next-intl/server";
import css from "@/components/auth/auth.module.css";
import { SiteNav } from "@/components/nav/site-nav";

export default async function NotFound() {
  const c = await getTranslations("common");
  const t = await getTranslations("authError");
  return (
    <>
      <SiteNav />
      <main id="content" className="page">
        <h1 className={css.huge}>{c("lost")}</h1>
        <div className="row" style={{ marginTop: 40 }}>
          <Link className="primary" href="/">
            {t("home")}
          </Link>
        </div>
      </main>
    </>
  );
}
