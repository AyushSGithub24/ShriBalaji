import Basket from "@/components/basket";
import { headers } from "next/headers";
import { z } from "zod";
import { getUserSession } from "@/lib/session";
import {
  accountsAvailable,
  findCheckoutContact,
  type CheckoutContact,
} from "@/lib/customer-accounts";
import { gateway } from "@/lib/razorpay";
import { customerDeliveryAddresses } from "@/lib/order-storage";

async function checkoutContact(
  session: Awaited<ReturnType<typeof getUserSession>>,
): Promise<CheckoutContact | undefined> {
  if (!session) return;
  if (
    typeof session.userId === "string" &&
    session.userId.startsWith("google:")
  ) {
    return {
      name: session.userName === "Customer" ? undefined : session.userName,
      email: session.googleEmail,
    };
  }
  if (!z.string().uuid().safeParse(session.userId).success) return;

  try {
    const host = (await headers()).get("host");
    if (!host) return;
    const origin = new URL("http://" + host).origin;
    if (!accountsAvailable(origin)) return;
    const saved = await findCheckoutContact(session.userId, origin);
    if (!saved) return;
    const phone = saved.tel?.replace(/[\s()-]/g, "").replace(/^\+91/, "");
    return {
      name: saved.name,
      email: saved.email,
      tel: phone && /^[6-9]\d{9}$/.test(phone) ? phone : undefined,
    };
  } catch {
    // A lookup failure should leave the form available for manual entry.
    return;
  }
}

export default async function Page() {
  const session = await getUserSession();
  const [contact, addresses] = await Promise.all([
    checkoutContact(session),
    session ? customerDeliveryAddresses(session.userId).catch(() => []) : [],
  ]);
  return (
    <Basket
      checkout={true}
      paymentMode={gateway()?.mode}
      contact={contact}
      addresses={addresses}
      signedIn={!!session}
    />
  );
}
