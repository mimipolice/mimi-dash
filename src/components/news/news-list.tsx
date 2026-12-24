"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import apiClient, { type Announcement } from "@/lib/apiClient";
import { formatDay } from "@/lib/format";
import { publicNews } from "@/lib/news";
import { Article } from "./article";
import css from "./news.module.css";

/** Every announcement opens in its place and has its own address. */
export function NewsList({ home }: { home: string }) {
  const t = useTranslations("news");
  const c = useTranslations("common");
  const severity = useTranslations("severity");
  const locale = useLocale();
  const path = usePathname();
  const open = path.match(/^\/announcements\/(\d+)/)?.[1];
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [failed, setFailed] = useState(false);
  const counted = useRef(new Set<number>());

  const load = useCallback(async () => {
    try {
      setItems(publicNews(await apiClient.getAnnouncements()));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => void load(), [load]);
  useAutoRefresh({ onRefresh: load });

  // addresses of the first version: /announcements#12
  useEffect(() => {
    const id = location.hash.match(/^#(\d+)$/)?.[1];
    if (id) history.replaceState(null, "", `/announcements/${id}`);
  }, []);

  const current = items?.find((a) => String(a.id) === open);
  const id = current?.id;
  useEffect(() => {
    if (id === undefined) return;
    document.getElementById(`news-${id}`)?.scrollIntoView({ block: "start" });
    if (counted.current.has(id)) return;
    counted.current.add(id);
    apiClient.recordAnnouncementView(id).then(
      ({ view_count }) => setItems((all) => all?.map((a) => (a.id === id ? { ...a, view_count } : a)) ?? all),
      () => {} // the backend refuses to count the same reader twice
    );
  }, [id]);

  const title = current?.title;
  useEffect(() => {
    document.title = title ? `${title} | Mimidactyl` : home;
  }, [title, home]);

  if (!items)
    return failed ? (
      <p role="alert">
        {c("failed")}{" "}
        <button type="button" className="inline" onClick={load}>
          {c("retry")}
        </button>
      </p>
    ) : (
      <p className="soft">{c("loading")}</p>
    );

  return (
    <>
      {open && !current && <p className={css.missing}>{t("missing")}</p>}
      {!items.length && <p className={css.name}>{t("empty")}</p>}
      <ol className={css.list}>
        {items.map((a) => {
          const on = String(a.id) === open;
          return (
            <li key={a.id} id={`news-${a.id}`}>
              <h2 className={css.name}>
                <a
                  href={on ? "/announcements" : `/announcements/${a.id}`}
                  aria-expanded={on}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    history.pushState(null, "", on ? "/announcements" : `/announcements/${a.id}`);
                  }}
                >
                  {a.title}
                </a>
              </h2>
              <p className={css.when}>
                <time className="soft" dateTime={a.published_at}>
                  {formatDay(a.published_at, locale)}
                </time>
                {a.severity !== "info" && <span data-severity={a.severity}>{severity(a.severity)}</span>}
              </p>
              {on && <Article item={a} />}
            </li>
          );
        })}
      </ol>
    </>
  );
}
