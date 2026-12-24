import { redirect } from "next/navigation";
import { AdminHead } from "@/components/admin/head";
import { checkAdmin } from "@/lib/auth-utils";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (await checkAdmin()) redirect("/dashboard");
  return (
    <div className="page">
      <AdminHead />
      {children}
    </div>
  );
}
