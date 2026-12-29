import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isOwner, ownerCookie } from "@/lib/owner-session";
import Manager from "./manager";

export const metadata = {
  title: "Store manager | Princorr",
  robots: { index: false, follow: false },
};
export default async function Page() {
  if (!isOwner((await cookies()).get(ownerCookie)?.value))
    redirect("/admin/login");
  return <Manager />;
}
