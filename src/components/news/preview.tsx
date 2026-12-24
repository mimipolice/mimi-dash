"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useLoad } from "@/hooks/use-load";
import { handleApiResponse } from "@/lib/apiHelper";
import type { Announcement } from "@/lib/apiClient";
import { formatDay } from "@/lib/format";
import { Article } from "./article";
import css from "./news.module.css";

export function NewsPreview({ id }: { id: string }) {
  const t = useTranslations("news");
  const c = useTranslations("common");
  const locale = useLocale();
  const { data, failed, again } = useLoad<Announcement[]>("/api/admin/announcements", async (r) => (await handleApiResponse(r)) ?? []);
  const item = data?.find((a) => String(a.id) === id);
  return (
    <>
      <p style={{ marginBottom: 32 }}>
        {t("preview")}{" "}
        <Link className="inline" href="/dashboard/admin/announcements">
          {t("back")}
        </Link>
      </p>
      {failed ? (
        <p role="alert">
          {c("failed")}{" "}
          <button type="button" className="inline" onClick={again}>
            {c("retry")}
          </button>
        </p>
      ) : !data ? (
        <p className="soft">{c("loading")}</p>
      ) : !item ? (
        <h1 className={css.name}>{t("missing")}</h1>
      ) : (
        <>
          <h1 className={css.name}>{item.title}</h1>
          <p className={css.when}>
            <time className="soft" dateTime={item.published_at}>
              {formatDay(item.published_at, locale)}
            </time>
          </p>
          <Article item={item} />
        </>
      )}
    </>
  );
}
