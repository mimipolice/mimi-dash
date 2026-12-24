"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import css from "@/components/auth/auth.module.css";

export default function PageError({ reset }: { error: Error; reset: () => void }) {
  const c = useTranslations("common");
  const t = useTranslations("authError");
  return (
    <main id="content" className="page">
      <h1 className={css.huge}>{c("broken")}</h1>
      <div className="row" style={{ marginTop: 40 }}>
        <button type="button" className="primary" onClick={reset}>
          {c("retry")}
        </button>
        <Link className="glass" href="/">
          {t("home")}
        </Link>
      </div>
    </main>
  );
}
