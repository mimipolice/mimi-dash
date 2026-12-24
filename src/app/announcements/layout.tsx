import { SiteNav } from "@/components/nav/site-nav";

export default function AnnouncementsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteNav />
      <main id="content" className="page">
        {children}
      </main>
    </>
  );
}
