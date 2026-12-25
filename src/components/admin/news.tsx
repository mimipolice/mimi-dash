"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AskDelete, Sheet } from "@/components/dialog";
import { Num } from "@/components/number";
import type { Announcement } from "@/lib/apiClient";
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncements,
  updateAnnouncement,
  type AnnouncementInput,
} from "@/lib/api/announcements";
import { fetchImageOptions } from "@/lib/api/routes";
import { formatDay } from "@/lib/format";
import { isPublic } from "@/lib/news";
import { AdminTable, Field, FormButtons, Note, SeverityChoice, State, useNote, useRows } from "./parts";
import css from "./admin.module.css";

export function NewsAdmin() {
  const t = useTranslations("newsAdmin");
  const a = useTranslations("admin");
  const s = useTranslations("severity");
  const locale = useLocale();
  const { rows, failed, load } = useRows(fetchAnnouncements);
  const [form, setForm] = useState<Announcement | "new" | null>(null);
  const [gone, setGone] = useState<Announcement | null>(null);
  const [note, setNote] = useNote();

  if (!rows) return <State failed={failed} again={load} />;
  return (
    <>
      <div className={css.bar}>
        <button type="button" className="primary" onClick={() => setForm("new")}>
          {t("create")}
        </button>
      </div>
      <Note>{note}</Note>
      <AdminTable<Announcement>
        rows={rows}
        empty={t("empty")}
        start={{ key: "published_at", direction: -1 }}
        columns={[
          { key: "title", name: a("title"), cell: (n) => <span className={css.main}>{n.title}</span> },
          { key: "severity", name: a("severity"), cell: (n) => <span className={css[n.severity]}>{s(n.severity)}</span> },
          {
            key: "published_at",
            name: t("date"),
            cell: (n) => {
              const day = formatDay(n.published_at, locale);
              return isPublic(n) ? <span className={`${css.day} soft`}>{day}</span> : t("later", { date: day });
            },
          },
          { key: "view_count", name: t("views"), right: true, cell: (n) => <Num value={n.view_count} /> },
        ]}
        actions={(n) => (
          <>
            <a className="word" href={`/announcements/preview/${n.id}`} target="_blank" rel="noopener">
              {t("preview")}
              <span className="unseen">{n.title}</span>
            </a>
            <button type="button" className="word" onClick={() => setForm(n)}>
              {a("edit")}
              <span className="unseen">{n.title}</span>
            </button>
            <button type="button" className="word" onClick={() => setGone(n)}>
              {a("remove")}
              <span className="unseen">{n.title}</span>
            </button>
          </>
        )}
      />
      {form && (
        <NewsForm
          item={form === "new" ? null : form}
          onClose={(saved) => {
            setForm(null);
            if (saved) {
              setNote(a("saved"));
              load();
            }
          }}
        />
      )}
      {gone && (
        <AskDelete
          name={gone.title}
          remove={() => deleteAnnouncement(String(gone.id))}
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

function NewsForm({ item, onClose }: { item: Announcement | null; onClose: (saved: boolean) => void }) {
  const t = useTranslations("newsAdmin");
  const a = useTranslations("admin");
  const [images, setImages] = useState<{ value: string }[]>([]);
  const [wrong, setWrong] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState("");
  useEffect(() => {
    // only suggestions: without them the address can still be typed
    fetchImageOptions().then(setImages, () => {});
  }, []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const sent = new FormData(e.currentTarget);
    const text = (k: string) => String(sent.get(k) ?? "");
    const missing = Object.fromEntries(["title", "content", "published_at"].filter((k) => !text(k).trim()).map((k) => [k, true]));
    setWrong(missing);
    const first = Object.keys(missing)[0];
    if (first) return (e.currentTarget.elements.namedItem(first) as HTMLElement).focus();
    const data = {
      title: text("title"),
      content: text("content"),
      severity: text("severity"),
      published_at: `${text("published_at")}T00:00:00.000Z`,
      image_url: text("image_url"),
    } as AnnouncementInput;
    setBusy(true);
    setTrouble("");
    try {
      if (item) await updateAnnouncement(String(item.id), data);
      else await createAnnouncement(data);
      onClose(true);
    } catch (err) {
      setTrouble((err as Error).message || a("saveFailed"));
      setBusy(false);
    }
  }
  const fine = (name: string) => () => setWrong((w) => ({ ...w, [name]: false }));
  const need = (name: string) => (wrong[name] ? a("required") : undefined);

  return (
    <Sheet title={item ? t("editing") : t("create")} onClose={() => !busy && onClose(false)}>
      <form className={css.form} onSubmit={save} noValidate>
        <Field label={a("title")} wrong={need("title")}>
          <input className="field" name="title" defaultValue={item?.title} aria-invalid={!!wrong.title} onChange={fine("title")} autoComplete="off" />
        </Field>
        <Field label={t("content")} hint={t("markdown")} wrong={need("content")}>
          <textarea className="field" name="content" defaultValue={item?.content} aria-invalid={!!wrong.content} onChange={fine("content")} />
        </Field>
        <SeverityChoice value={item?.severity ?? "info"} />
        <div className={css.two}>
          <Field label={t("date")} wrong={need("published_at")}>
            <input
              className="field"
              name="published_at"
              type="date"
              defaultValue={item?.published_at?.slice(0, 10)}
              aria-invalid={!!wrong.published_at}
              onChange={fine("published_at")}
            />
          </Field>
          <Field label={t("image")}>
            <input className="field" name="image_url" list="images" defaultValue={item?.image_url ?? ""} autoComplete="off" />
            <datalist id="images">
              {images.map((i) => (
                <option key={i.value} value={i.value} />
              ))}
            </datalist>
          </Field>
        </div>
        <FormButtons busy={busy} trouble={trouble} onCancel={() => onClose(false)} />
      </form>
    </Sheet>
  );
}
