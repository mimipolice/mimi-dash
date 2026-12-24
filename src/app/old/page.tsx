import type { Metadata } from "next";
import Link from "next/link";
import { FoxVideo } from "@/components/home/fox-video";
import appConfig from "@/config";

export const metadata: Metadata = { title: `Welcome to the Fox Den! | ${appConfig.metadata.title}` };

/** The first front page of the site: the fox keeps dancing. */
export default function OldPage() {
  return (
    <main id="content" className="fox">
      <FoxVideo />
      <div>
        <h1 className="title">Welcome to the Fox Den!</h1>
        <p className="soft">A place of joy and endless dancing.</p>
        <Link className="primary" href="/dashboard">
          Enter Dashboard
        </Link>
      </div>
    </main>
  );
}
