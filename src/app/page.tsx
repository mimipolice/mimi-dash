import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { FoilCard } from "@/components/home/foil-card";
import { LanguageSelect } from "@/components/nav/language-select";
import { SiteNav } from "@/components/nav/site-nav";
import css from "@/components/home/home.module.css";
import appConfig from "@/config";

export default async function LandingPage() {
  const [t, reviews] = await Promise.all([getTranslations("home"), getTranslations("reviews")]);
  const { mimiPolice, mimiDLC } = appConfig.botInviteLinks;
  return (
    <>
      <SiteNav />
      <main id="content">
        <section className={css.hero}>
          <FoilCard picture={appConfig.cardPicture} />
          <div className={css.words}>
            <h1 className={css.name}>{t("title")}</h1>
            <p className={css.line}>{t("line")}</p>
            <div className="row">
              <a className="primary" href={mimiPolice} target="_blank" rel="noopener">
                {t("invitePolice")}
              </a>
              <a className="glass" href={mimiDLC} target="_blank" rel="noopener">
                {t("inviteDlc")}
              </a>
            </div>
          </div>
        </section>

        <section className={css.about}>
          <h2 className={css.slogan}>{t("slogan")}</h2>
          <p className={css.lead}>{t("about")}</p>
          <ul className={css.features}>
            {(["f1", "f2", "f3", "f4"] as const).map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
        </section>

        <section className={css.reviews} aria-labelledby="reviews">
          <h2 id="reviews" className="soft">{t("reviews")}</h2>
          {(["1", "2", "3"] as const).map((k) => (
            <figure key={k}>
              <blockquote>{reviews(`${k}.quote`)}</blockquote>
              <figcaption>
                <span className="strong">{reviews(`${k}.name`)}</span>
                <span className="soft">{reviews(`${k}.title`)}</span>
              </figcaption>
            </figure>
          ))}
        </section>

        <section className={css.end}>
          <Image
            src="/images/card/cat.webp"
            width={3195}
            height={3113}
            alt="月岡芳年《風俗三十二相》：うるささう"
            sizes="100vw"
          />
          <div className={css.meow}>
            <h2 className={css.slogan}>{t("meow")}</h2>
            <Link className="primary" href="/dashboard">
              {t("start")}
            </Link>
          </div>
        </section>
      </main>
      <footer className={css.footer}>
        <p>{t("footer")}</p>
        <nav>
          <Link className="word" href="/docs">{t("docs")}</Link>
          <Link className="word" href="/old">{t("old")}</Link>
          <a className="word" href={appConfig.sourceUrl} target="_blank" rel="noopener">{t("source")}</a>
          <LanguageSelect />
        </nav>
        <p className="soft">© 2025 {appConfig.metadata.title} {t("rights")}</p>
      </footer>
    </>
  );
}
