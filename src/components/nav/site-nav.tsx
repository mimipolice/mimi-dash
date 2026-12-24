import { auth } from "@/auth";
import appConfig from "@/config";
import { NavBar } from "./nav-bar";

export async function SiteNav() {
  const session = await auth();
  const user = session?.user;
  return (
    <NavBar
      user={
        user
          ? {
              id: user.id ?? "",
              name: user.name ?? "",
              admin: appConfig.admins.some((a) => a.id === user.id),
            }
          : null
      }
    />
  );
}
