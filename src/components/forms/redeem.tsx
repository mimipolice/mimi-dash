"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Num } from "@/components/number";
import { formatNumber } from "@/lib/format";
import css from "./forms.module.css";

interface Answer {
  message?: string;
  reward_amount?: string | number;
  error?: { message: string } | string;
}

export function Redeem() {
  const t = useTranslations("redeem");
  const c = useTranslations("common");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState("");
  const [won, setWon] = useState<{ amount: number; balance: number | null } | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const again = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (won) again.current?.focus();
  }, [won]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!code.trim()) {
      setTrouble(t("empty"));
      field.current?.focus();
      return;
    }
    setBusy(true);
    setTrouble("");
    try {
      const response = await fetch("/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const answer: Answer = await response.json();
      const amount = parseFloat(String(answer.reward_amount));
      if (Number.isFinite(amount)) {
        const user = await fetch("/api/userinfo")
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
        setWon({ amount, balance: user?.balance ?? null });
        setCode("");
      } else {
        setTrouble(answer.message || (typeof answer.error === "string" ? answer.error : answer.error?.message) || t("failed"));
        field.current?.focus();
      }
    } catch {
      setTrouble(t("failed"));
    } finally {
      setBusy(false);
    }
  }

  if (won)
    return (
      <div className={css.form} role="status">
        <h1>{t("title")}</h1>
        <p className={css.result}>
          <Num value={won.amount} signed />
        </p>
        <p style={{ fontSize: 20 }}>{won.balance === null ? c("droplets") : t("balance", { n: formatNumber(won.balance) })}</p>
        <div className="row">
          <button ref={again} type="button" className="glass" onClick={() => setWon(null)}>
            {t("again")}
          </button>
        </div>
      </div>
    );

  return (
    <form className={css.form} onSubmit={send} noValidate>
      <h1>
        <label htmlFor="code">{t("title")}</label>
      </h1>
      <input
        ref={field}
        id="code"
        className={css.giant}
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setTrouble("");
        }}
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="go"
        aria-invalid={!!trouble}
        aria-describedby="trouble"
      />
      <p id="trouble" className={`${css.message} trouble`} role="alert">
        {trouble}
      </p>
      <div className="row">
        <button className="primary" disabled={busy}>
          {busy ? t("busy") : t("submit")}
        </button>
      </div>
    </form>
  );
}
