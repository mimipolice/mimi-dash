"use client";

import { useLocale, useTranslations } from "next-intl";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Announcement } from "@/lib/apiClient";
import { parseDiscordTimestamp } from "@/lib/discord-timestamp";
import { formatNumber } from "@/lib/format";
import css from "./news.module.css";

/** The text of one announcement. Links and pictures go through the filter of react-markdown: no javascript: links. */
export function Article({ item }: { item: Announcement }) {
  const t = useTranslations("news");
  const locale = useLocale();
  return (
    <div className={css.article}>
      {item.image_url && (
        // hosts are not known beforehand, and a small picture must keep its own size
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image_url} alt="" loading="lazy" />
      )}
      <div className="prose">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ href, children }) => (
              <a href={href} {...(href?.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
                {children}
              </a>
            ),
          }}
        >
          {parseDiscordTimestamp(item.content, locale)}
        </ReactMarkdown>
      </div>
      <p className={css.by}>
        {item.author_name && <span>{item.author_name}</span>}
        <span className="soft">{t("views", { n: formatNumber(item.view_count) })}</span>
      </p>
    </div>
  );
}
