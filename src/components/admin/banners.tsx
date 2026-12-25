"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AskDelete, Sheet } from "@/components/dialog";
import { bannerBody, bannerWrong, unreadIn, type Wrong } from "@/lib/admin-forms";
import type { Banner } from "@/lib/apiClient";
import { createBanner, deleteBanner, fetchBanners, updateBanner } from "@/lib/api/banners";
import { fetchRouteOptions } from "@/lib/api/routes";
import { formatTime } from "@/lib/format";
import { AdminTable, Field, FormButtons, Note, SeverityChoice, State, TimeField, useNote, useRows } from "./parts";
import css from "./admin.module.css";

export function BannersAdmin() {
  const t = useTranslations("banners");
  const a = useTranslations("admin");
  const s = useTranslations("severity");
  const locale = useLocale();
  const { rows, failed, load } = useRows(fetchBanners);
  const [form, setForm] = useState<Banner | "new" | null>(null);
  const [gone, setGone] = useState<Banner | null>(null);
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
      <AdminTable<Banner>
        rows={rows}
        empty={t("empty")}
        start={{ key: "display_from", direction: -1 }}
        columns={[
          {
            key: "title",
            name: a("title"),
            cell: (b) => (
              <>
                <span className={css.main}>{b.title}</span>
                {b.short_description && <div className="soft">{b.short_description}</div>}
              </>
            ),
          },
          { key: "url", name: t("url"), cell: (b) => <span className="soft">{b.url || a("none")}</span> },
          { key: "severity", name: a("severity"), cell: (b) => <span className={css[b.severity]}>{s(b.severity)}</span> },
          { key: "display_from", name: t("from"), cell: (b) => (b.display_from ? formatTime(b.display_from, locale) : t("now")) },
          { key: "display_until", name: t("until"), cell: (b) => (b.display_until ? formatTime(b.display_until, locale) : t("forever")) },
        ]}
        actions={(b) => (
          <>
            <button type="button" className="word" onClick={() => setForm(b)}>
              {a("edit")}
              <span className="unseen">{b.title}</span>
            </button>
            <button type="button" className="word" onClick={() => setGone(b)}>
              {a("remove")}
              <span className="unseen">{b.title}</span>
            </button>
          </>
        )}
      />
      {form && (
        <BannerForm
          banner={form === "new" ? null : form}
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
          remove={() => deleteBanner(gone.id)}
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

function BannerForm({ banner, onClose }: { banner: Banner | null; onClose: (saved: boolean) => void }) {
  const t = useTranslations("banners");
  const a = useTranslations("admin");
  const [routes, setRoutes] = useState<{ value: string }[]>([]);
  const [wrong, setWrong] = useState<Wrong>({});
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState("");
  useEffect(() => {
    fetchRouteOptions().then(setRoutes, () => {});
  }, []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const sent = new FormData(e.currentTarget);
    const text = (k: string) => String(sent.get(k) ?? "");
    const found = bannerWrong(text, unreadIn(e.currentTarget));
    setWrong(found);
    const first = Object.keys(found)[0];
    if (first) return (e.currentTarget.elements.namedItem(first) as HTMLElement).focus();
    const data = bannerBody(text, !!banner);
    setBusy(true);
    setTrouble("");
    try {
      if (banner) await updateBanner(banner.id, data);
      else await createBanner(data);
      onClose(true);
    } catch (err) {
      setTrouble((err as Error).message || a("saveFailed"));
      setBusy(false);
    }
  }

  const fine = (name: string) => setWrong((w) => ({ ...w, [name]: undefined }));

  return (
    <Sheet title={banner ? t("editing") : t("create")} onClose={() => !busy && onClose(false)}>
      <form className={css.form} onSubmit={save} noValidate>
        <Field label={a("title")} wrong={wrong.title && a(wrong.title)}>
          <input className="field" name="title" defaultValue={banner?.title} aria-invalid={!!wrong.title} onChange={() => fine("title")} autoComplete="off" />
        </Field>
        <Field label={t("short")}>
          <input className="field" name="short" defaultValue={banner?.short_description ?? ""} autoComplete="off" />
        </Field>
        <Field label={t("url")}>
          <input className="field" name="url" list="routes" defaultValue={banner?.url ?? ""} autoComplete="off" />
          <datalist id="routes">
            {routes.map((r) => (
              <option key={r.value} value={r.value} />
            ))}
          </datalist>
        </Field>
        <SeverityChoice value={banner?.severity ?? "info"} />
        <div className={css.two}>
          <TimeField name="display_from" label={t("from")} hint={t("nowHint")} value={banner?.display_from} wrong={wrong} fine={fine} />
          <TimeField name="display_until" label={t("until")} hint={t("foreverHint")} value={banner?.display_until} wrong={wrong} fine={fine} />
        </div>
        <FormButtons busy={busy} trouble={trouble} onCancel={() => onClose(false)} />
      </form>
    </Sheet>
  );
}
