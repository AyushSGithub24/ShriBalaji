import { acceptWebhook } from "@/lib/orders";
import { authentic, capturedPayment, gateway } from "@/lib/razorpay";

export async function POST(req: Request) {
  const config = gateway();
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const raw = await req.text();
  if (
    !config ||
    !secret ||
    !authentic(raw, req.headers.get("x-razorpay-signature"), secret)
  )
    return new Response(null, { status: 401 });
  try {
    const event = JSON.parse(raw);
    if (event.event !== "payment.captured")
      return new Response(null, { status: 204 });
    const payment = capturedPayment.parse(event.payload.payment.entity);
    return new Response(null, {
      status: (await acceptWebhook(payment, config.mode)) ? 204 : 409,
    });
  } catch {
    return new Response(null, { status: 400 });
  }
}
