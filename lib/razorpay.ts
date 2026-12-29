import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export function gateway() {
  const key = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const mode = key?.startsWith("rzp_test_")
    ? "test"
    : key?.startsWith("rzp_live_") &&
        process.env.PRINCORR_ENABLE_LIVE_PAYMENTS === "true"
      ? "live"
      : undefined;
  if (!key || !secret || !mode) return null;
  return { key, secret, mode } as const;
}

export function authentic(
  message: string,
  signature: string | null,
  secret: string,
) {
  if (!signature || !/^[\da-f]{64}$/i.test(signature)) return false;
  return timingSafeEqual(
    createHmac("sha256", secret).update(message).digest(),
    Buffer.from(signature, "hex"),
  );
}

export const paymentId = z.string().regex(/^pay_[a-zA-Z0-9]+$/);
const providerOrderId = z.string().regex(/^order_[a-zA-Z0-9]+$/);
export const capturedPayment = z.object({
  id: paymentId,
  order_id: providerOrderId,
  status: z.literal("captured"),
  currency: z.literal("INR"),
  amount: z.number().int().positive(),
  amount_refunded: z.literal(0).optional(),
  notes: z
    .object({ princorrOrder: z.string().uuid() })
    .passthrough()
    .optional(),
});

async function request(
  config: NonNullable<ReturnType<typeof gateway>>,
  path: string,
  data?: object,
) {
  const response = await fetch("https://api.razorpay.com/v1/" + path, {
    method: data ? "POST" : "GET",
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(config.key + ":" + config.secret).toString("base64"),
      "Content-Type": "application/json",
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error("Razorpay is unavailable.");
  return response.json();
}

export async function createGatewayOrder(
  config: NonNullable<ReturnType<typeof gateway>>,
  id: string,
  amount: number,
) {
  return providerOrderId.parse(
    (
      await request(config, "orders", {
        amount,
        currency: "INR",
        receipt: id,
        partial_payment: false,
      })
    ).id,
  );
}

export async function fetchPayment(
  config: NonNullable<ReturnType<typeof gateway>>,
  id: string,
) {
  return capturedPayment.safeParse(
    await request(config, "payments/" + paymentId.parse(id)),
  );
}

export async function findCaptured(
  config: NonNullable<ReturnType<typeof gateway>>,
  providerId: string,
) {
  const data = await request(
    config,
    "orders/" + providerOrderId.parse(providerId) + "/payments",
  );
  for (const item of data.items ?? []) {
    const payment = capturedPayment.safeParse(item);
    if (payment.success) return payment.data;
  }
}
