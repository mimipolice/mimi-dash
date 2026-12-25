"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { AskDelete, Sheet } from "@/components/dialog";
import { Id, Num } from "@/components/number";
import { couponBody, couponWrong, unreadIn, type Wrong } from "@/lib/admin-forms";
import {
  createCoupon,
  deleteCoupon,
  fetchCoupons,
  fetchCouponUsage,
  updateCoupon,
  type Coupon,
  type CouponUsageData,
} from "@/lib/api/coupons";
import { formatDay, formatNumber, formatTime } from "@/lib/format";
import { countByDay, couponState, toLocalField } from "@/lib/lists";
import { AdminTable, Field, FormButtons, Note, State, useNote, useRows } from "./parts";
import css from "./admin.module.css";

export function CouponsAdmin() {
  const t = useTranslations("coupons");
  const a = useTranslations("admin");
  const n = useTranslations("nav");
  const locale = useLocale();
  const { rows, failed, load } = useRows(fetchCoupons);
  const [form, setForm] = useState<Coupon | "new" | null>(null);
  const [usage, setUsage] = useState<Coupon | null>(null);
  const [gone, setGone] = useState<Coupon | null>(null);
  const [note, setNote] = useNote();
  const [copied, setCopied] = useNote<{ id: string; text: string }>();

  if (!rows) return <State failed={failed} again={load} />;

  const used = (c: Coupon) => Number(c.actual_used_count) || 0;
  const copy = async (c: Coupon) => {
    try {
      await navigator.clipboard.writeText(c.code);
      setCopied({ id: c.id, text: n("copied") });
    } catch {
      setCopied({ id: c.id, text: n("copyFailed") });
    }
  };
  return (
    <>
      <div className={css.sums}>
        <p>
          <b>
            <Num value={rows.length} />
          </b>
          {t("count")}
        </p>
        <p>
          <b>
            <Num value={rows.reduce((sum, c) => sum + used(c), 0)} />
          </b>
          {t("used")}
        </p>
        <p>
          <b>
            <Num value={rows.reduce((sum, c) => sum + used(c) * (Number(c.reward_amount) || 0), 0)} />
          </b>
          {t("paid")}
        </p>
      </div>
      <UsageChart coupons={rows} />
      <div className={css.bar}>
        <button type="button" className="primary" onClick={() => setForm("new")}>
          {t("create")}
        </button>
      </div>
      <Note>{note}</Note>
      <AdminTable<Coupon>
        rows={rows}
        empty={t("empty")}
        start={{ key: "created_at", direction: -1 }}
        columns={[
          {
            key: "code",
            name: t("code"),
            cell: (c) => {
              const state = couponState(c);
              return (
                <>
                  <button type="button" className={css.main} aria-label={t("copy", { code: c.code })} onClick={() => copy(c)}>
                    {c.code}
                  </button>
                  {copied?.id === c.id && (
                    <span className={`${css.copied} soft`} role="status">
                      {copied.text}
                    </span>
                  )}
                  {state !== "active" && <div className="soft">{t(state)}</div>}
                </>
              );
            },
          },
          { key: "reward_amount", name: t("reward"), right: true, cell: (c) => <Num value={c.reward_amount} /> },
          { key: "actual_used_count", name: t("usedOf"), right: true, cell: (c) => <Num value={c.actual_used_count} /> },
          { key: "usage_limit", name: t("limit"), right: true, cell: (c) => (Number(c.usage_limit) > 0 ? <Num value={c.usage_limit!} /> : t("unlimited")) },
          { key: "expires_at", name: t("expires"), cell: (c) => (c.expires_at ? formatTime(c.expires_at, locale) : t("never")) },
          { key: "created_at", name: t("created"), cell: (c) => <span className={`${css.day} soft`}>{formatDay(c.created_at, locale)}</span> },
          { key: "updated_at", name: t("updated"), cell: (c) => <span className={`${css.day} soft`}>{formatDay(c.updated_at, locale)}</span> },
        ]}
        actions={(c) => (
          <>
            <button type="button" className="word" onClick={() => setUsage(c)}>
              {t("usage")}
              <span className="unseen">{c.code}</span>
            </button>
            <button type="button" className="word" onClick={() => setForm(c)}>
              {a("edit")}
              <span className="unseen">{c.code}</span>
            </button>
            <button type="button" className="word" onClick={() => setGone(c)}>
              {a("remove")}
              <span className="unseen">{c.code}</span>
            </button>
          </>
        )}
      />
      {form && (
        <CouponForm
          coupon={form === "new" ? null : form}
          onClose={(saved) => {
            setForm(null);
            if (saved) {
              setNote(a("saved"));
              load();
            }
          }}
        />
      )}
      {usage && <UsageSheet coupon={usage} onClose={() => setUsage(null)} />}
      {gone && (
        <AskDelete
          name={gone.code}
          remove={() => deleteCoupon(gone.id)}
          onClose={(done) => {
            setGone(null);
            if (done) {
              setNote(a("removed"));
              load();
            }
          }}
        />
      )}
    </>
  );
}

function UsageChart({ coupons }: { coupons: Coupon[] }) {
  const t = useTranslations("coupons");
  const locale = useLocale();
  const [days, setDays] = useState(90);
  const [at, setAt] = useState<number | null>(null);
  const bars = useMemo(
    () => countByDay(coupons.map((c) => ({ at: c.created_at, count: Number(c.actual_used_count) })), days),
    [coupons, days]
  );
  const most = Math.max(1, ...bars.map((b) => b.count));
  const say = (b: { day: string; count: number }) => t("day", { date: formatDay(b.day, locale), n: formatNumber(b.count) });
  return (
    <section className={css.chart} aria-label={t("chart")}>
      <header>
        <p>{at !== null && bars[at] ? say(bars[at]) : t("chart")}</p>
        {[90, 30, 7].map((d) => (
          <button key={d} type="button" className="word" aria-pressed={days === d} onClick={() => setDays(d)}>
            {t("days", { n: d })}
          </button>
        ))}
      </header>
      <div className={css.bars} onMouseLeave={() => setAt(null)}>
        {bars.map((b, i) => (
          <button
            key={b.day}
            type="button"
            tabIndex={b.count ? 0 : -1}
            aria-label={say(b)}
            style={{ "--part": `${(b.count / most) * 100}%` } as React.CSSProperties}
            onMouseEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
            onBlur={() => setAt(null)}
          />
        ))}
      </div>
      <p className={`${css.scale} soft`}>
        <span>{formatDay(bars[0].day, locale)}</span>
        <span>{formatDay(bars[bars.length - 1].day, locale)}</span>
      </p>
    </section>
  );
}

function CouponForm({ coupon, onClose }: { coupon: Coupon | null; onClose: (saved: boolean) => void }) {
  const t = useTranslations("coupons");
  const a = useTranslations("admin");
  const [wrong, setWrong] = useState<Wrong>({});
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState("");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const sent = new FormData(e.currentTarget);
    const text = (k: string) => String(sent.get(k) ?? "").trim();
    const found = couponWrong(text, unreadIn(e.currentTarget));
    setWrong(found);
    const first = Object.keys(found)[0];
    if (first) return (e.currentTarget.elements.namedItem(first) as HTMLElement).focus();

    const data = couponBody(text, sent.get("is_active") === "on");
    setBusy(true);
    setTrouble("");
    try {
      if (coupon) await updateCoupon({ ...coupon, ...data, id: coupon.id });
      else await createCoupon(data);
      onClose(true);
    } catch (err) {
      setTrouble((err as Error).message || a("saveFailed"));
      setBusy(false);
    }
  }

  const fine = (name: string) => setWrong((w) => ({ ...w, [name]: undefined }));
  const say = (name: string) => wrong[name] && a(wrong[name]);
  const field = (name: "code" | "reward_amount" | "usage_limit", label: string, type = "text", hint?: string) => (
    <Field label={label} hint={hint} wrong={say(name)}>
      <input
        className="field"
        name={name}
        type={type}
        inputMode={type === "number" ? "numeric" : undefined}
        min={type === "number" ? 0 : undefined}
        defaultValue={coupon?.[name] ?? ""}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={!!wrong[name]}
        // onChange stays silent from 10e to nothing: the value is "" both times
        onInput={() => fine(name)}
      />
    </Field>
  );

  return (
    <Sheet title={coupon ? t("editing") : t("create")} onClose={() => !busy && onClose(false)}>
      <form className={css.form} onSubmit={save} noValidate>
        {field("code", t("code"))}
        <div className={css.two}>
          {field("reward_amount", t("reward"), "number")}
          {field("usage_limit", t("limit"), "number", t("unlimitedHint"))}
        </div>
        <Field label={t("expires")} hint={t("neverHint")}>
          <input className="field" name="expires_at" type="datetime-local" defaultValue={toLocalField(coupon?.expires_at)} />
        </Field>
        {coupon && (
          <label className={css.check}>
            <input type="checkbox" name="is_active" defaultChecked={coupon.is_active} />
            {t("active")}
          </label>
        )}
        <FormButtons busy={busy} trouble={trouble} onCancel={() => onClose(false)} />
      </form>
    </Sheet>
  );
}

function UsageSheet({ coupon, onClose }: { coupon: Coupon; onClose: () => void }) {
  const t = useTranslations("coupons");
  const c = useTranslations("common");
  const locale = useLocale();
  const [data, setData] = useState<CouponUsageData | null>(null);
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let stale = false;
    setFailed(false);
    fetchCouponUsage(coupon.id).then(
      (d) => !stale && setData(d),
      () => !stale && setFailed(true)
    );
    return () => {
      stale = true;
    };
  }, [coupon.id, turn]);
  const s = data?.statistics;
  return (
    <Sheet title={coupon.code} onClose={onClose}>
      {!data || !s ? (
        <State failed={failed} again={() => setTurn((n) => n + 1)} />
      ) : (
        <>
          <div className={css.sums} style={{ margin: 0 }}>
            <p>
              <b>
                <Num value={s.total_used} />
              </b>
              {t("used")}
            </p>
            <p>
              <b>
                <Num value={s.unique_users} />
              </b>
              {t("people")}
            </p>
            <p>
              <b>
                {s.remaining_uses === null ? t("unlimited") : <Num value={s.remaining_uses} />}
              </b>
              {s.remaining_uses === null ? t("limit") : t("left")}
            </p>
          </div>
          {data.usage_details.length ? (
            <>
              <p>
                {s.first_used && <span>{t("first", { when: formatTime(s.first_used, locale) })}</span>}
                <br />
                {s.last_used && <span>{t("last", { when: formatTime(s.last_used, locale) })}</span>}
              </p>
              <div className={css.scroll}>
                <table className={css.usage}>
                  <thead className="soft">
                    <tr>
                      <th>{t("who")}</th>
                      <th>Discord ID</th>
                      <th>{t("when")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.usage_details.map((u) => (
                      <tr key={u.id}>
                        <td>{u.user_name}</td>
                        <td className="soft">
                          <Id value={u.user_id} />
                        </td>
                        <td>{formatTime(u.used_at, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p>{t("unused")}</p>
          )}
        </>
      )}
      <div className="row">
        <button type="button" className="glass" onClick={onClose}>
          {c("close")}
        </button>
      </div>
    </Sheet>
  );
}
