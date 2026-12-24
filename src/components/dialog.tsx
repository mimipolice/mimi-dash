"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

/** A native dialog over the whole page. It is only in the page while it is open. */
export function Sheet({
  title,
  onClose,
  ask = false,
  first,
  children,
}: {
  title: string;
  onClose: () => void;
  /** a short question in the middle of the screen */
  ask?: boolean;
  /** what gets the focus, otherwise the browser picks the first control */
  first?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const dialog = box.current!;
    const before = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    first?.current?.focus();
    return () => {
      dialog.close();
      before?.focus?.();
    };
  }, [first]);
  return (
    <dialog
      ref={box}
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault();
        close.current();
      }}
    >
      <div className={`sheet ${ask ? "ask" : ""}`}>
        <h2 id="sheet-title" className="title">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}

/** Deleting asks first; the safe answer has the focus. */
export function AskDelete({ name, remove, onClose }: { name: string; remove: () => Promise<unknown>; onClose: (done: boolean) => void }) {
  const t = useTranslations("admin");
  const c = useTranslations("common");
  const cancel = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState("");
  return (
    <Sheet ask title={t("removeAsk", { name })} first={cancel} onClose={() => !busy && onClose(false)}>
      <p style={{ fontSize: 20 }}>{t("removeNote")}</p>
      {trouble && (
        <p className="trouble" role="alert">
          {trouble}
        </p>
      )}
      <div className="row">
        <button ref={cancel} type="button" className="glass" disabled={busy} onClick={() => onClose(false)}>
          {c("cancel")}
        </button>
        <button
          type="button"
          className="primary bad"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setTrouble("");
            try {
              await remove();
              onClose(true);
            } catch (e) {
              setTrouble((e as Error).message || t("removeFailed"));
              setBusy(false);
            }
          }}
        >
          {busy ? t("removing") : t("remove")}
        </button>
      </div>
    </Sheet>
  );
}
