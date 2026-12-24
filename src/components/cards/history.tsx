"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Num } from "@/components/number";
import { useLoad } from "@/hooks/use-load";
import { formatTime } from "@/lib/format";
import css from "./cards.module.css";

export interface Change {
  id: number | string;
  change_amount: number;
  balance_after: number;
  reason: string;
  created_at: string;
}

const PAGE = 8;

export async function readHistory(r: Response): Promise<{ rows: Change[]; total: number }> {
  const answer = await r.json();
  if (!answer.success) throw new Error("history");
  const rows: Change[] = answer.data ?? [];
  return { rows, total: answer.pagination?.total ?? rows.length };
}

export function BalanceHistory({ userId }: { userId: string }) {
  const t = useTranslations("cards");
  const c = useTranslations("common");
  const locale = useLocale();
  const [page, setPage] = useState(0);
  const { data, failed, busy, again } = useLoad(
    `/api/admin/balance-history/${encodeURIComponent(userId)}?limit=${PAGE}&offset=${page * PAGE}`,
    readHistory
  );

  if (failed)
    return (
      <p role="alert">
        {t("historyFailed")}{" "}
        <button type="button" className="inline" onClick={again}>
          {c("retry")}
        </button>
      </p>
    );
  if (!data) return <p className="soft">{c("loading")}</p>;
  if (!data.total) return <p className="soft">{t("historyEmpty")}</p>;

  const last = Math.max(0, Math.ceil(data.total / PAGE) - 1);
  return (
    <>
      <table className={css.history} aria-busy={busy}>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.id}>
              <td className="soft">
                <time dateTime={r.created_at}>{formatTime(r.created_at, locale)}</time>
              </td>
              <td>{r.reason}</td>
              <td className="strong">
                <Num value={r.change_amount} signed />
              </td>
              <td className="soft" title={t("after")}>
                <Num value={r.balance_after} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {last > 0 && (
        <div className={css.pages}>
          <button type="button" className="word" disabled={page === 0 || busy} onClick={() => setPage(page - 1)}>
            {t("newer")}
          </button>
          <button type="button" className="word" disabled={page >= last || busy} onClick={() => setPage(page + 1)}>
            {t("older")}
          </button>
        </div>
      )}
    </>
  );
}
