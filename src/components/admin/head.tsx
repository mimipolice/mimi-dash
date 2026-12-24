"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import css from "./admin.module.css";

export function AdminHead() {
  const t = useTranslations("admin");
  const path = usePathname();
  const pages = [
    ["/dashboard/admin/coupons", t("coupons")],
    ["/dashboard/admin/announcements", t("news")],
    ["/dashboard/admin/banners", t("banners")],
  ];
  return (
    <nav className={`title ${css.pages}`}>
      {pages.map(([href, text]) =>
        href === path ? (
          <h1 key={href} aria-current="page">
            {text}
          </h1>
        ) : (
          <Link key={href} href={href}>
            {text}
          </Link>
        )
      )}
    </nav>
  );
}
