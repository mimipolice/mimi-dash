"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useLoad } from "@/hooks/use-load";
import { handleApiResponse } from "@/lib/apiHelper";
import { findDocs, type DocumentMetadata } from "@/lib/docs";
import { formatDay } from "@/lib/format";
import css from "@/components/news/news.module.css";

export function DocsList() {
  const t = useTranslations("docs");
  const c = useTranslations("common");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const { data, failed, again } = useLoad<DocumentMetadata[]>("/api/docs", async (r) => (await handleApiResponse(r)) ?? []);
  const found = findDocs(data ?? [], query);
  return (
    <>
      <h1 className="unseen">{t("title")}</h1>
      <input
        type="search"
        className="field"
        style={{ maxWidth: 460, marginBottom: 56 }}
        placeholder={t("search")}
        aria-label={t("search")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {failed ? (
        <p role="alert">
          {c("failed")}{" "}
          <button type="button" className="inline" onClick={again}>
            {c("retry")}
          </button>
        </p>
      ) : !data ? (
        <p className="soft">{c("loading")}</p>
      ) : !found.length ? (
        <p>{query.trim() ? t("none", { q: query.trim() }) : t("empty")}</p>
      ) : (
        <ul className={css.list}>
          {found.map((d) => (
            <li key={d.slug}>
              <h2 className={css.name}>
                <Link href={`/docs/${d.slug}`}>{locale === "en" ? d.titleEn : d.title}</Link>
              </h2>
              <p style={{ marginTop: 10 }}>{locale === "en" ? d.descriptionEn : d.description}</p>
              <p className="soft">{t("updated", { date: formatDay(d.lastUpdated, locale) })}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
