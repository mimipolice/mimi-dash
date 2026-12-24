import { redirect } from "next/navigation";

/** The profile and the start page are one page now; old links keep working. */
export default function MyProfilePage() {
  redirect("/dashboard");
}
