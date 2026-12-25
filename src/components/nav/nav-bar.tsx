"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LanguageSelect } from "./language-select";
import css from "./nav.module.css";

interface NavUser {
  id: string;
  name: string;
  admin: boolean;
}

export function NavBar({ user }: { user: NavUser | null }) {
  const t = useTranslations("nav");
  const path = usePathname();
  const menu = useRef<HTMLDivElement>(null);
  // only for browsers without popovers (Safari before 17): there the button opens the menu itself
  const [open, setOpen] = useState(false);

  useEffect(() => {
    menu.current?.hidePopover?.();
    setOpen(false);
  }, [path]);

  const own = [
    { href: "/dashboard", text: t("cards"), on: path === "/dashboard" },
    { href: "/dashboard/droplets/coupons", text: t("redeem"), on: path === "/dashboard/droplets/coupons" },
    { href: "/dashboard/droplets/transfer", text: t("transfer"), on: path === "/dashboard/droplets/transfer" },
  ];
  const all = [
    { href: "/announcements", text: t("announcements"), on: path.startsWith("/announcements") },
    { href: "/docs", text: t("docs"), on: path.startsWith("/docs") },
    ...(user?.admin
      ? [{ href: "/dashboard/admin/coupons", text: t("admin"), on: path.startsWith("/dashboard/admin") }]
      : []),
  ];
  const word = (l: { href: string; text: string; on: boolean }, extra = "") => (
    <Link key={l.href} className={`word ${extra}`} href={l.href} aria-current={l.on ? "page" : undefined}>
      {l.text}
    </Link>
  );

  return (
    <header className={css.bar} data-front={path === "/" || undefined}>
      <nav className={css.words}>
        {user ? (
          <>
            {own.map((l) => word(l))}
            {all.map((l) => word(l, css.spare))}
          </>
        ) : (
          <>
            {path !== "/" && word({ href: "/", text: t("home"), on: false })}
            {all.map((l) => word(l))}
            {word({ href: "/dashboard", text: t("login"), on: path === "/auth/login" })}
          </>
        )}
      </nav>
      {user && (
        <>
          <button
            className={`word ${css.name}`}
            popoverTarget="account"
            type="button"
            onClick={() => menu.current && !menu.current.showPopover && setOpen(!open)}
          >
            <span>{user.name}</span>
          </button>
          <div ref={menu} id="account" popover="auto" data-open={open || undefined} className={css.menu}>
            {path !== "/" && word({ href: "/", text: t("home"), on: false })}
            <div className={css.more}>{all.map((l) => word(l))}</div>
            <CopyId id={user.id} />
            <a className="word" href="/go/panel" target="_blank" rel="noopener">
              {t("support")}
            </a>
            <LanguageSelect />
            {/* a plain link: prefetching this address would log the reader out */}
            <a className="word" href="/auth/logout">
              {t("logout")}
            </a>
          </div>
        </>
      )}
    </header>
  );
}

function CopyId({ id }: { id: string }) {
  const t = useTranslations("nav");
  const [state, setState] = useState<"copyId" | "copied" | "copyFailed">("copyId");
  const back = useRef(0);
  useEffect(() => () => clearTimeout(back.current), []);
  return (
    <button
      type="button"
      className="word"
      aria-live="polite"
      onClick={async () => {
        clearTimeout(back.current);
        try {
          await navigator.clipboard.writeText(id);
          setState("copied");
        } catch {
          setState("copyFailed");
        }
        back.current = window.setTimeout(() => setState("copyId"), 2000);
      }}
    >
      {t(state)}
    </button>
  );
}
