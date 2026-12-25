"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Num } from "@/components/number";
import { useLoad } from "@/hooks/use-load";
import { byRarity, type RarityCount } from "@/lib/deck";
import { formatNumber, formatShare } from "@/lib/format";
import { CardDeck } from "./deck";
import { BalanceHistory, type Change, readHistory } from "./history";
import css from "./cards.module.css";

interface UserInfo {
  balance: number;
  assets?: { oil_ticket: number; total_card_value: number; total_stock_value: number };
  main_statistics?: { total_draw: number; total_game_played: number; card_collection_rate: number };
}

interface Statistics {
  basic_stats: {
    total_draws: number;
    unique_cards: number;
    new_cards: { count: number; percentage: number };
    wish_hits: { count: number; percentage: number };
  };
  rarity_distribution: (RarityCount & { percentage: number })[];
  pool_distribution: { pool_key: string; count: number; percentage: number }[];
  luck_analysis: { avg_top_tier_draw: number; longest_drought: number; luck_index: number; luck_mood_key: string };
  server_comparison: { rate_diff_percentage: number; user_top_tier_rate: number; total_draws_rank: number } | null;
  most_drawn_cards: { card_name: string; rarity_icon: string; draw_count: number }[];
}

const NONE: RarityCount[] = [];

export function MyCards({ userId, children }: { userId: string; children?: React.ReactNode }) {
  const t = useTranslations("cards");
  const c = useTranslations("common");
  const n = useTranslations("nav");
  const pools = useTranslations("pools");
  const moods = useTranslations("moods");
  const [pool, setPool] = useState("");
  const [known, setKnown] = useState<string[]>([]);
  const words = useRef<HTMLDivElement>(null);

  const user = useLoad<UserInfo>("/api/userinfo");
  const stats = useLoad<Statistics>(`/api/gacha/statistics${pool && `?pool_type=${encodeURIComponent(pool)}`}`);
  const recent = useLoad<{ rows: Change[]; total: number }>(
    `/api/admin/balance-history/${encodeURIComponent(userId)}?limit=3&offset=0`,
    readHistory
  );

  const s = stats.data;
  // the answer for one pool names only that pool: the menu keeps the longest list
  if (s && s.pool_distribution.length > known.length) setKnown(s.pool_distribution.map((p) => p.pool_key));
  const rows = useMemo(() => (s ? byRarity(s.rarity_distribution) : NONE), [s]);
  const drawn = s?.basic_stats.total_draws ?? 0;
  const poolName = (key: string) => (pools.has(key) ? pools(key) : key);

  return (
    <>
      <section className={css.stage} aria-busy={user.busy || stats.busy}>
        <CardDeck rows={rows} label={t("deck")} words={words} />
        <div className={css.top}>
          <h1 className={css.balance}>
            {user.data ? (
              <Num value={user.data.balance ?? 0} />
            ) : user.failed ? (
              <span className="unseen">{n("cards")}</span>
            ) : (
              <span className={css.wait}>{c("loading")}</span>
            )}
          </h1>
          {user.failed ? (
            <Again
              onClick={() => {
                user.again();
                if (stats.failed) stats.again();
              }}
            />
          ) : (
            <p className={css.unit} style={{ visibility: user.data ? undefined : "hidden" }}>
              {c("droplets")}
            </p>
          )}

          <div ref={words} className={css.luck}>
            {known.length > 0 && (
              <select className={`plain ${css.pick}`} aria-label={t("pool")} value={pool} onChange={(e) => setPool(e.target.value)}>
                <option value="">{t("allPools")}</option>
                {known.map((key) => (
                  <option key={key} value={key}>
                    {poolName(key)}
                  </option>
                ))}
              </select>
            )}
            {stats.failed ? (
              // one line is enough when nothing could be read
              !user.failed && <Again onClick={stats.again} />
            ) : (
              s && (
                <>
                  {drawn > 0 ? (
                    <>
                      <p className="strong">{t("drew", { n: formatNumber(drawn) })}</p>
                      {s.luck_analysis.avg_top_tier_draw > 0 && (
                        <p className="soft">{t("average", { n: formatNumber(s.luck_analysis.avg_top_tier_draw, 1) })}</p>
                      )}
                      {s.luck_analysis.longest_drought > 0 && (
                        <p className="soft">{t("drought", { n: formatNumber(s.luck_analysis.longest_drought) })}</p>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="strong">{pool ? t("emptyPool") : t("empty")}</p>
                      {!pool && <p className="soft">{t("emptyLine")}</p>}
                    </>
                  )}
                </>
              )
            )}
          </div>
        </div>

        <div className={css.side}>
          {recent.data && recent.data.rows.length > 0 && (
            <ul className={css.recent}>
              {recent.data.rows.map((r) => (
                <li key={r.id}>
                  <span>{r.reason}</span>
                  <b>
                    <Num value={r.change_amount} signed />
                  </b>
                </li>
              ))}
            </ul>
          )}
          <div className="row">
            <Link className="glass" href="/dashboard/droplets/transfer">
              {n("transfer")}
            </Link>
            <Link className="primary" href="/dashboard/droplets/coupons">
              {n("redeem")}
            </Link>
          </div>
        </div>
      </section>

      <div className={css.lists}>
        {s && drawn > 0 && (
          <>
            <Part title={t("rarity")}>
              {rows.map((r) => (
                <Row key={r.rarity} name={r.rarity.startsWith("Unknown") ? t("unknown") : r.rarity} more={formatShare(s.rarity_distribution.find((x) => x.rarity === r.rarity)?.percentage ?? 0)}>
                  <Num value={r.count} />
                </Row>
              ))}
              <Row name={t("unique")}>
                <Num value={s.basic_stats.unique_cards} />
              </Row>
              <Row name={t("fresh")} more={formatShare(s.basic_stats.new_cards.percentage, 1)}>
                <Num value={s.basic_stats.new_cards.count} />
              </Row>
              <Row name={t("wish")} more={formatShare(s.basic_stats.wish_hits.percentage, 1)}>
                <Num value={s.basic_stats.wish_hits.count} />
              </Row>
            </Part>

            <Part title={t("luck")}>
              {moods.has(s.luck_analysis.luck_mood_key) && <p className={css.mood}>{moods(s.luck_analysis.luck_mood_key)}</p>}
              <p>{t("luckIndex", { n: formatNumber(s.luck_analysis.luck_index) })}</p>
              {s.server_comparison && (
                <>
                  <p>{t("myRate", { p: formatNumber(s.server_comparison.user_top_tier_rate, 3) + "%" })}</p>
                  <p>
                    {s.server_comparison.rate_diff_percentage === 0
                      ? t("same")
                      : t(s.server_comparison.rate_diff_percentage > 0 ? "above" : "below", {
                          p: formatNumber(Math.abs(s.server_comparison.rate_diff_percentage)) + "%",
                        })}
                  </p>
                  <p>{t("rank", { n: formatNumber(s.server_comparison.total_draws_rank) })}</p>
                  <p className="soft">{t("hourly")}</p>
                </>
              )}
            </Part>

            {s.pool_distribution.length > 0 && (
              <Part title={t("pool")}>
                {s.pool_distribution.map((p) => (
                  <Row key={p.pool_key} name={poolName(p.pool_key)} more={pool ? undefined : formatShare(p.percentage, 1)}>
                    <Num value={p.count} />
                  </Row>
                ))}
              </Part>
            )}

            {s.most_drawn_cards.length > 0 && (
              <Part title={t("most")}>
                {s.most_drawn_cards.map((m, i) => (
                  <Row key={i} name={m.card_name} more={m.rarity_icon}>
                    {t("times", { n: formatNumber(m.draw_count) })}
                  </Row>
                ))}
              </Part>
            )}
          </>
        )}

        {user.data && (
          <Part title={t("assets")}>
            <Row name={t("tickets")}>
              <Num value={user.data.assets?.oil_ticket ?? 0} />
            </Row>
            <Row name={t("cardValue")}>
              <Num value={user.data.assets?.total_card_value ?? 0} />
            </Row>
            <Row name={t("stockValue")}>
              <Num value={user.data.assets?.total_stock_value ?? 0} />
            </Row>
            <Row name={t("games")}>
              <Num value={user.data.main_statistics?.total_game_played ?? 0} />
            </Row>
            <Row name={t("collection")}>{formatNumber(user.data.main_statistics?.card_collection_rate ?? 0)}%</Row>
          </Part>
        )}

        <Part title={t("history")}>
          <BalanceHistory userId={userId} />
        </Part>
        {children}
      </div>
    </>
  );
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={css.part}>
      <h2 className="head">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function Row({ name, more, children }: { name: string; more?: string; children: React.ReactNode }) {
  return (
    <p className={css.row}>
      <span>{name}</span>
      <span className="soft">{more}</span>
      <span>{children}</span>
    </p>
  );
}

export function Again({ onClick }: { onClick: () => void }) {
  const c = useTranslations("common");
  return (
    <p className={css.again} role="alert">
      {c("failed")}{" "}
      <button type="button" className="inline" onClick={onClick}>
        {c("retry")}
      </button>
    </p>
  );
}
