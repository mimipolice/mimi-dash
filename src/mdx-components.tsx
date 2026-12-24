import type { MDXComponents } from "mdx/types";
import Link from "next/link";

/** Text looks the way `.prose` in globals.css says; only links need a decision. */
const components: MDXComponents = {
  wrapper: ({ children }) => <article className="prose">{children}</article>,
  a: ({ children, href = "" }) =>
    href.startsWith("/") ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} {...(href.startsWith("#") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
        {children}
      </a>
    ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
