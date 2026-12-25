"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Wrong } from "@/lib/admin-forms";
import { sortRows, toLocalField, type Direction } from "@/lib/lists";
import css from "./admin.module.css";

export interface Column<T> {
  key: keyof T;
  name: string;
  /** numbers stand on the right */
  right?: boolean;
  cell: (row: T) => React.ReactNode;
}

export function AdminTable<T extends { id: string | number }>({
  rows,
  columns,
  start,
  actions,
  empty,
}: {
  rows: T[];
  columns: Column<T>[];
  start: { key: keyof T; direction: Direction };
  actions: (row: T) => React.ReactNode;
  empty: string;
}) {
  const t = useTranslations("admin");
  const [order, setOrder] = useState(start);
  const sorted = useMemo(() => sortRows(rows, order.key, order.direction), [rows, order]);
  if (!rows.length) return <p className="head">{empty}</p>;
  return (
    <div className={css.scroll}>
      <table className={css.table}>
        <thead>
          <tr>
            {columns.map((c) => {
              const on = order.key === c.key;
              return (
                <th
                  key={String(c.key)}
                  className={c.right ? css.right : ""}
                  aria-sort={on ? (order.direction === 1 ? "ascending" : "descending") : undefined}
                >
                  <button
                    type="button"
                    className="word"
                    aria-label={t("sortBy", { column: c.name })}
                    aria-pressed={on}
                    onClick={() => setOrder({ key: c.key, direction: on && order.direction === -1 ? 1 : -1 })}
                  >
                    {c.name}
                    {on && <span aria-hidden>{order.direction === 1 ? "↑" : "↓"}</span>}
                  </button>
                </th>
              );
            })}
            <th>
              <span className="unseen">{t("edit")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id}>
              {columns.map((c) => (
                <td key={String(c.key)} className={c.right ? css.right : ""} data-name={c.name}>
                  {c.cell(row)}
                </td>
              ))}
              <td className={css.actions}>{actions(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Loads the rows of a page and says what happened last. */
export function useRows<T>(read: () => Promise<T[]>) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    try {
      setRows(await read());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [read]);
  useEffect(() => void load(), [load]);
  return { rows, failed, load };
}

export function State({ failed, again }: { failed: boolean; again: () => void }) {
  const c = useTranslations("common");
  return failed ? (
    <p role="alert">
      {c("failed")}{" "}
      <button type="button" className="inline" onClick={again}>
        {c("retry")}
      </button>
    </p>
  ) : (
    <p className="soft">{c("loading")}</p>
  );
}

/** A result that stays for a few seconds. */
export function useNote<T = string>() {
  const [note, setNote] = useState<T | null>(null);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 4000);
    return () => clearTimeout(id);
  }, [note]);
  return [note, setNote] as const;
}

/** Stands at the lower edge of the window, wherever the list is scrolled to. */
export function Note({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className={css.note}>
      {children}
    </p>
  );
}

export function Field({
  label,
  hint,
  wrong,
  children,
}: {
  label: string;
  hint?: string;
  wrong?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={css.field}>
      <span className="soft">{label}</span>
      {children}
      {wrong ? (
        <span className="trouble" role="alert">
          {wrong}
        </span>
      ) : (
        hint && <span className="soft">{hint}</span>
      )}
    </label>
  );
}

/** A day with its time. `fine` takes the sentence at the field away again. */
export function TimeField({
  name,
  label,
  hint,
  value,
  wrong,
  fine,
}: {
  name: string;
  label: string;
  hint: string;
  value?: string | null;
  wrong: Wrong;
  fine: (name: string) => void;
}) {
  const t = useTranslations("admin");
  return (
    <Field label={label} hint={hint} wrong={wrong[name] && t(wrong[name])}>
      <input
        className="field"
        name={name}
        type="datetime-local"
        defaultValue={toLocalField(value)}
        aria-invalid={!!wrong[name]}
        onChange={() => fine(name)}
        // the browser says nothing when a date without a time is emptied again
        onBlur={(e) => wrong[name] && !e.currentTarget.validity.badInput && fine(name)}
      />
    </Field>
  );
}

export function SeverityChoice({ value }: { value: string }) {
  const t = useTranslations("admin");
  const s = useTranslations("severity");
  return (
    <fieldset className={css.choice}>
      <legend className="soft">{t("severity")}</legend>
      {(["info", "warning", "alert"] as const).map((k) => (
        <label key={k}>
          <input className="unseen" type="radio" name="severity" value={k} defaultChecked={value === k} />
          <span>{s(k)}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function FormButtons({ busy, trouble, onCancel }: { busy: boolean; trouble: string; onCancel: () => void }) {
  const t = useTranslations("admin");
  const c = useTranslations("common");
  return (
    <>
      {trouble && (
        <p className="trouble" role="alert">
          {trouble}
        </p>
      )}
      <div className="row">
        <button className="primary" disabled={busy}>
          {busy ? t("saving") : t("save")}
        </button>
        <button type="button" className="glass" disabled={busy} onClick={onCancel}>
          {c("cancel")}
        </button>
      </div>
    </>
  );
}
