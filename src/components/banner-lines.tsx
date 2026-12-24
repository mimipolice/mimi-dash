"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import apiClient, { type Banner } from "@/lib/apiClient";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import css from "./banner-lines.module.css";

/** What is going on right now, above the page. Colour only for trouble. */
export function BannerLines() {
  const c = useTranslations("common");
  const [banners, setBanners] = useState<Banner[]>([]);
  const [closed, setClosed] = useState<string[]>([]);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      setBanners(await apiClient.getActiveBanners());
    } catch {
      // the page works without them; the next round tries again
    }
  }, []);
  useEffect(() => void load(), [load]);
  useAutoRefresh({ onRefresh: load });

  const open = banners.filter((b) => !closed.includes(b.id));
  useEffect(() => {
    const root = document.documentElement;
    const measure = () => root.style.setProperty("--over", `${box.current?.offsetHeight ?? 0}px`);
    measure();
    const sized = new ResizeObserver(measure);
    if (box.current) sized.observe(box.current);
    return () => {
      sized.disconnect();
      root.style.removeProperty("--over");
    };
  }, [open.length]);

  if (!open.length) return null;
  return (
    <div ref={box} className={css.lines} role="status">
      {open.map((b) => (
        <p key={b.id} className={css.line} data-severity={b.severity}>
          <Title banner={b} />
          {b.short_description && <span className="soft">{b.short_description}</span>}
          <button type="button" className="word" onClick={() => setClosed((ids) => [...ids, b.id])}>
            {c("close")}
            <span className="unseen">{b.title}</span>
          </button>
        </p>
      ))}
    </div>
  );
}

function Title({ banner }: { banner: Banner }) {
  const { url, title } = banner;
  if (!url) return <span className={css.title}>{title}</span>;
  if (url.startsWith("/") && !url.startsWith("//"))
    return (
      <Link className={`${css.title} inline`} href={url}>
        {title}
      </Link>
    );
  const safe = /^https?:\/\//i.test(url);
  return safe ? (
    <a className={`${css.title} inline`} href={url} target="_blank" rel="noopener noreferrer">
      {title}
    </a>
  ) : (
    <span className={css.title}>{title}</span>
  );
}
