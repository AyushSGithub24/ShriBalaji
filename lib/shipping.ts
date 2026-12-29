import type { Order } from "./items";
export type DeliveryState =
  "Not configured" | "Sending" | "Accepted" | "Failed" | "No opt-in";
export type Shipment = {
  courier: string;
  tracking: string;
  email: DeliveryState;
  whatsapp: DeliveryState;
  attempt?: number;
};
export function initial(courier: string, tracking: string, o: Order): Shipment {
  return {
    courier,
    tracking,
    email: "Not configured",
    whatsapp: o.customer.whatsapp ? "Not configured" : "No opt-in",
  };
}
export async function sendShipping(
  o: Order,
  channel: "email" | "whatsapp",
): Promise<DeliveryState> {
  const s = o.shipment!,
    id = o.id.slice(0, 8).toUpperCase(),
    env = process.env;
  if (channel === "whatsapp" && !o.customer.whatsapp) return "No opt-in";
  const {
    RESEND_API_KEY,
    PRINCORR_FROM,
    TWILIO_ACCOUNT_SID: sid,
    TWILIO_AUTH_TOKEN: token,
    TWILIO_WHATSAPP_FROM: from,
    TWILIO_CONTENT_SID: template,
  } = env;
  const text =
    "Princorr order #" +
    id +
    " has shipped.\nCourier: " +
    s.courier +
    "\nTracking ID: " +
    s.tracking +
    "\nUse this ID on your courier’s website.";
  try {
    const signal = AbortSignal.timeout(9000);
    if (channel === "email") {
      if (!RESEND_API_KEY || !PRINCORR_FROM) return "Not configured";
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal,
        headers: {
          Authorization: "Bearer " + RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": "ship-" + o.id,
        },
        body: JSON.stringify({
          from: PRINCORR_FROM,
          to: [o.customer.email],
          subject: "Princorr #" + id + " has shipped",
          text,
        }),
      });
      return r.ok ? "Accepted" : "Failed";
    }
    if (!sid || !token || !from || !template) return "Not configured";
    const r = await fetch(
      "https://api.twilio.com/2010-04-01/Accounts/" +
        encodeURIComponent(sid) +
        "/Messages.json",
      {
        method: "POST",
        signal,
        headers: {
          Authorization:
            "Basic " + Buffer.from(sid + ":" + token).toString("base64"),
        },
        body: new URLSearchParams({
          From: "whatsapp:" + from.replace(/^whatsapp:/, ""),
          To: "whatsapp:+91" + o.customer.tel,
          ContentSid: template,
          ContentVariables: JSON.stringify({
            "1": id,
            "2": s.courier,
            "3": s.tracking,
          }),
        }),
      },
    );
    return r.ok ? "Accepted" : "Failed";
  } catch {
    return "Failed";
  }
}
