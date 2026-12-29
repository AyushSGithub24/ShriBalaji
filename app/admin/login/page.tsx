import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isOwner, ownerCookie } from "@/lib/owner-session";
import OwnerLogin from "../owner-login";

export const metadata = {
  title: "Store owner sign-in | Princorr",
  robots: { index: false, follow: false },
};
export default async function Page() {
  if (isOwner((await cookies()).get(ownerCookie)?.value)) redirect("/admin");
  return <OwnerLogin />;
}
