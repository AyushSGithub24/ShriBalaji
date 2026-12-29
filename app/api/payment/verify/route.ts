import { z } from "zod";
import { acceptPayment, get } from "@/lib/orders";
import { authentic, fetchPayment, gateway, paymentId } from "@/lib/razorpay";

export async function POST(req: Request) {
  try {
    const value = z
      .object({
        id: z.string().uuid(),
        razorpay_payment_id: paymentId,
        razorpay_order_id: z.string(),
        razorpay_signature: z.string(),
      })
      .parse(await req.json());
    const config = gateway();
    const order = (await get(value.id)).payment;
    if (
      config &&
      order?.orderId &&
      order.mode === config.mode &&
      value.razorpay_order_id === order.orderId &&
      authentic(
        order.orderId + "|" + value.razorpay_payment_id,
        value.razorpay_signature,
        config.secret,
      )
    ) {
      const payment = await fetchPayment(config, value.razorpay_payment_id);
      if (payment.success && (await acceptPayment(value.id, payment.data)))
        return Response.json({ id: value.id });
    }
  } catch {}
  return Response.json(
    { message: "Payment is awaiting verification." },
    { status: 409 },
  );
}
