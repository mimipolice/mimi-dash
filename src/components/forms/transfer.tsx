"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Num } from "@/components/number";
import { useLoad } from "@/hooks/use-load";
import { formatNumber } from "@/lib/format";
import { checkTransfer, groupAmount, readAmount, transferTrouble } from "@/lib/transfer";
import css from "./forms.module.css";

interface Details {
  transfer_amount: number;
  fee_amount: number;
  sender_balance_after: number;
  receiver_balance_after: number;
}

export function Transfer() {
  const t = useTranslations("transfer");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [wrong, setWrong] = useState<{ to?: string; amount?: string }>({});
  const [trouble, setTrouble] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Details | null>(null);
  const user = useLoad<{ balance: number }>("/api/userinfo");
  const who = useRef<HTMLInputElement>(null);
  const much = useRef<HTMLInputElement>(null);
  const again = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (done) again.current?.focus();
  }, [done]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const found = checkTransfer(to, amount);
    setWrong(found);
    setTrouble("");
    if (found.to) return who.current?.focus();
    if (found.amount) return much.current?.focus();
    setBusy(true);
    try {
      const response = await fetch("/api/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: to.trim(), coins: readAmount(amount) }),
      });
      const answer = await response.json();
      if (answer.success && answer.transfer_details) {
        setDone(answer.transfer_details);
        setTo("");
        setAmount("");
      } else {
        const said: string | undefined = answer.message || (typeof answer.error === "string" ? answer.error : answer.error?.message);
        const key = transferTrouble(said);
        setTrouble(key ? t(key) : said!);
      }
    } catch {
      setTrouble(t("transferFailed"));
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div className={css.form} role="status">
        <h1>{t("received")}</h1>
        <p className={css.result}>
          <Num value={done.transfer_amount} />
        </p>
        <dl className={css.rows}>
          <dt className="soft">{t("feePaid")}</dt>
          <dd>
            <Num value={done.fee_amount} />
          </dd>
          <dt className="soft">{t("yours")}</dt>
          <dd>
            <Num value={done.sender_balance_after} />
          </dd>
          <dt className="soft">{t("theirs")}</dt>
          <dd>
            <Num value={done.receiver_balance_after} />
          </dd>
        </dl>
        <div className="row">
          <button ref={again} type="button" className="glass" onClick={() => {
              setDone(null);
              user.again();
            }}>
            {t("again")}
          </button>
        </div>
      </div>
    );

  return (
    <form className={css.form} onSubmit={send} noValidate>
      <h1 className="unseen">{t("title")}</h1>
      <div className={css.pair}>
        <label>
          {t("toField")}
          <input
            ref={who}
            className={`${css.giant} ${css.id}`}
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setWrong((w) => ({ ...w, to: undefined }));
            }}
            autoFocus
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={!!wrong.to}
            aria-describedby="trouble"
          />
        </label>
        <label>
          <span className={css.over}>
            {t("amount")}
            {user.data && <span>{t("have", { n: formatNumber(user.data.balance ?? 0) })}</span>}
          </span>
          <input
            ref={much}
            className={`${css.giant} ${css.id}`}
            value={amount}
            onChange={(e) => {
              const { value, selectionEnd } = e.target;
              // inside the number, or while an input method is at work, new gaps would move the cursor
              const wait = selectionEnd !== value.length || (e.nativeEvent as InputEvent).isComposing;
              setAmount(wait ? value : groupAmount(value));
              setWrong((w) => ({ ...w, amount: undefined }));
            }}
            onBlur={() => setAmount(groupAmount(amount))}
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={!!wrong.amount}
            aria-describedby="trouble"
          />
        </label>
      </div>
      <p id="trouble" className={css.message} role="alert">
        {wrong.to || wrong.amount || trouble ? (
          <span className="trouble">{wrong.to ? t(wrong.to) : wrong.amount ? t(wrong.amount) : trouble}</span>
        ) : (
          <span className="soft">{t("fee")}</span>
        )}
      </p>
      <div className="row">
        <button className="primary" disabled={busy}>
          {busy ? t("busy") : t("submit")}
        </button>
      </div>
    </form>
  );
}
