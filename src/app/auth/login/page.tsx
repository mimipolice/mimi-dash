import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { SiteNav } from "@/components/nav/site-nav";
import css from "@/components/auth/auth.module.css";
import appConfig from "@/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: `${t("login")} | ${appConfig.metadata.title}` };
}

export default async function Login() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");
  const t = await getTranslations("login");

  async function discordLogin() {
    "use server";
    await signIn("discord", { redirectTo: "/dashboard" });
  }

  return (
    <>
      <SiteNav />
      <main id="content" className={css.login}>
        <Image
          className={css.picture}
          src="/images/card/cat.webp"
          width={3195}
          height={3113}
          alt="月岡芳年《風俗三十二相》：うるささう"
          sizes="(max-aspect-ratio: 23/20) 100vw, 100vh"
          priority
        />
        <div className={css.words}>
          <h1 className={css.hello}>{t("title")}</h1>
          <form action={discordLogin}>
            <button className="primary">{t("discord")}</button>
          </form>
          <p className="soft">
            {t.rich("agree", {
              terms: (text) => (
                <Link className="inline" href="/docs/terms">
                  {text}
                </Link>
              ),
              privacy: (text) => (
                <Link className="inline" href="/docs/privacy">
                  {text}
                </Link>
              ),
            })}
          </p>
        </div>
      </main>
    </>
  );
}
