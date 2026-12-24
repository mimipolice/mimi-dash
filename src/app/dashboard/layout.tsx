import { BannerLines } from "@/components/banner-lines";
import { SiteNav } from "@/components/nav/site-nav";

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <BannerLines />
      <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
        <SiteNav />
        <main id="content">{children}</main>
      </div>
    </>
  );
}
