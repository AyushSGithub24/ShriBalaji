import { initial, sendShipping } from "./shipping";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { cloudEnabled, signedDownload, uploadObject } from "./cloud-store";
import {
  findOrder,
  findPaymentOrder,
  findTrackingOrders,
  persistOrder,
  readOrders,
} from "./order-storage";
import {
  existsSync,
  writeFileSync,
  readdirSync,
  readFileSync,
  mkdirSync,
  renameSync,
} from "node:fs";
import { folder, file } from "./inventory";
import { stages, type Order } from "./items";
import sharp from "sharp";
import { attribution } from "./analytics-shared";
import {
  type capturedPayment,
  createGatewayOrder,
  findCaptured,
  gateway,
} from "./razorpay";
const idSchema = z.string().uuid();
const base = (id: string) => "order-" + idSchema.parse(id);
export async function get(id: string) {
  const order = await findOrder(idSchema.parse(id));
  if (!order) throw Error("Order not found");
  return order;
}
const headers = { "Cache-Control": "private, no-store" };
export async function listOrders() {
  const orders = (await readOrders()).sort((a, b) =>
    b.created.localeCompare(a.created),
  );
  return Response.json(orders, { headers });
}
export async function progress(input: unknown) {
  const { id, status, previous } = z
    .object({ id: idSchema, status: z.enum(stages), previous: z.enum(stages) })
    .parse(input);
  const previousOrder = await get(id);
  const o = structuredClone(previousOrder);
  if (o.payment && (!o.payment.paidAt || o.payment.mode === "test"))
    return Response.json(
      { message: "A captured live payment is required before production." },
      { status: 409 },
    );
  if (
    previous !== o.status ||
    stages.indexOf(status) !== stages.indexOf(previous) + 1
  )
    return Response.json(
      { message: "Refresh to see the latest order status." },
      { status: 409 },
    );
  if (status === "Shipped") {
    const field = z
      .string()
      .trim()
      .min(1)
      .max(90)
      .regex(/^[^\r\n\t]+$/);
    const { courier, tracking } = z
      .object({ courier: field, tracking: field })
      .parse(input);
    o.shipment = initial(courier, tracking, o);
  }
  o.status = status;
  o.history.push({ status, at: new Date().toISOString() });
  if (!(await persistOrder(o, previousOrder)))
    return Response.json(
      { message: "Order changed. Refresh and try again." },
      { status: 409 },
    );
  if (status === "Shipped") return notify(o.id);
  return listOrders();
}
export async function download(q: URLSearchParams) {
  const o = await get(String(q.get("id"))),
    i = Number(q.get("line")),
    j = Number(q.get("index"));
  if (!Number.isInteger(i) || !Number.isInteger(j) || !o.items[i]?.files[j])
    throw Error();
  const filename =
    o.id.slice(0, 8) +
    "-" +
    (i + 1) +
    "-" +
    (j + 1) +
    "-" +
    o.items[i].files[j].replace(/[^a-zA-Z0-9_.-]/g, "_");
  if (cloudEnabled())
    return new Response(null, {
      status: 302,
      headers: {
        ...headers,
        Location: await signedDownload(
          o.items[i].fileKeys?.[j] ??
            "orders/" + base(o.id) + "-" + i + "-" + j,
          filename,
        ),
        "Referrer-Policy": "no-referrer",
      },
    });
  const bytes = readFileSync(file(base(o.id) + "-" + i + "-" + j));
  return new Response(new Uint8Array(bytes), {
    headers: {
      ...headers,
      "X-Content-Type-Options": "nosniff",
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
const field = z.string().trim().min(1).max(250);
const customer = z.object({
  name: field,
  email: field.email(),
  tel: z.string().regex(/^[6-9]\d{9}$/),
  "postal-code": z.string().regex(/^[1-9]\d{5}$/),
  "address-line1": field,
  "address-line2": z.string().max(250),
  "address-level1": field,
  "address-level2": field,
  whatsapp: z.literal("on").optional(),
});
export async function record(
  form: FormData,
  bill: Order["bill"],
  items: Order["items"],
  customerAccountId?: string,
) {
  const id = idSchema.parse(form.get("id")),
    method = z.enum(["Online", "Cash on delivery"]).parse(form.get("method"));
  const buyer = customer.parse(Object.fromEntries(form));
  const campaign = attribution.safeParse(
    form.get("attribution")
      ? JSON.parse(String(form.get("attribution")))
      : null,
  );
  const config = gateway();
  if (method === "Online" && !config)
    return Response.json(
      {
        message:
          "Online payment is unavailable. Choose cash on delivery to continue.",
      },
      { status: 503 },
    );
  const amount = Math.round(bill.total * 100);
  if (method === "Online" && (!Number.isSafeInteger(amount) || amount < 100))
    return Response.json(
      { message: "The minimum online payment is ₹1." },
      { status: 400 },
    );
  const created = new Date().toISOString();
  const staged: { name: string; bytes: Buffer }[] = [];
  for (const [i, item] of items.entries()) {
    const uploads = form.getAll("line" + i);
    if (uploads.length > 14) throw Error();
    for (const [j, f] of uploads.entries()) {
      if (!(f instanceof File) || !f.size || f.size > 12 * 1024 * 1024)
        throw Error();
      const bytes = Buffer.from(await f.arrayBuffer());
      const ext =
        bytes.subarray(0, 5).toString() === "%PDF-"
          ? "pdf"
          : (await sharp(bytes, { limitInputPixels: 80000000 }).metadata())
              .format;
      if (!ext || !["jpeg", "png", "webp", "pdf"].includes(ext)) throw Error();
      item.files.push(
        (f.name
          .replace(/\.[^.]*$/, "")
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 65) || "design") +
          "." +
          ext,
      );
      const name = base(id) + "-" + i + "-" + j;
      if (cloudEnabled()) {
        item.fileKeys ??= [];
        item.fileKeys.push("orders/" + id + "/" + randomUUID());
      }
      staged.push({ name: item.fileKeys?.[j] ?? name, bytes });
    }
  }
  if (!(await findOrder(id))) {
    if (cloudEnabled()) {
      for (const f of staged) await uploadObject(f.name, f.bytes);
    } else {
      mkdirSync(folder, { recursive: true });
      for (const f of staged)
        writeFileSync(file(f.name), f.bytes, { mode: 0o600 });
    }
    await persistOrder({
      id,
      created,
      status: "Pending",
      history: [{ at: created, status: "Pending" }],
      customer: buyer,
      customerAccountId,
      items,
      bill,
      method,
      attribution: campaign.success ? campaign.data : undefined,
      payment:
        method === "Online" && config
          ? { mode: config.mode, amount }
          : undefined,
    });
  }
  const order = await get(id);
  if (order.customerAccountId !== customerAccountId) {
    return Response.json(
      {
        message:
          "Your sign-in changed during checkout. Review your details before trying again.",
        resetAttempt: true,
      },
      { status: 409 },
    );
  }
  if (
    order.method !== method ||
    !isDeepStrictEqual(buyer, order.customer) ||
    !isDeepStrictEqual(JSON.parse(JSON.stringify(bill)), order.bill) ||
    !isDeepStrictEqual(
      items.map(({ files, fileKeys, ...item }) => item),
      order.items.map(({ files, fileKeys, ...item }) => item),
    )
  )
    return Response.json(
      {
        message:
          "Checkout details changed. Refresh the cart to start a new order.",
      },
      { status: 409 },
    );
  if (method !== "Online") return Response.json({ id }, { headers });
  if (!config || order.payment?.mode !== config.mode)
    return Response.json(
      { message: "This payment session is unavailable." },
      { status: 409 },
    );
  try {
    const orderId = await ensureGatewayOrder(config, order);
    const captured = await findCaptured(config, orderId);
    if (captured && (await acceptPayment(id, captured)))
      return Response.json({ id, paid: true }, { headers });
    return Response.json(
      { id, payment: { key: config.key, orderId, amount, mode: config.mode } },
      { headers },
    );
  } catch {
    return Response.json(
      {
        message:
          "Could not contact Razorpay. Keep the same checkout details and try again.",
      },
      { status: 502 },
    );
  }
}

const creating = new Map<string, Promise<string>>();
async function ensureGatewayOrder(
  config: NonNullable<ReturnType<typeof gateway>>,
  order: Order,
) {
  if (order.payment?.orderId) return order.payment.orderId;
  const pending = creating.get(order.id);
  if (pending) return pending;
  const operation = createGatewayOrder(
    config,
    order.id,
    order.payment!.amount,
  ).then(async (orderId) => {
    const current = await get(order.id);
    if (current.payment?.orderId) return current.payment.orderId;
    const next = structuredClone(current);
    next.payment!.orderId = orderId;
    if (await persistOrder(next, current)) return orderId;
    const winner = (await get(order.id)).payment?.orderId;
    if (!winner) throw Error("Retry payment setup");
    return winner;
  });
  creating.set(order.id, operation);
  try {
    return await operation;
  } finally {
    creating.delete(order.id);
  }
}

export async function acceptPayment(
  id: string,
  payment: z.infer<typeof capturedPayment>,
) {
  const order = await get(id);
  const saved = order.payment;
  if (
    !saved ||
    saved.orderId !== payment.order_id ||
    saved.amount !== payment.amount
  )
    return false;
  if (saved.paidAt) return saved.paymentId === payment.id;
  const next = structuredClone(order);
  next.payment!.paymentId = payment.id;
  next.payment!.paidAt = new Date().toISOString();
  if (await persistOrder(next, order)) return true;
  return (await get(id)).payment?.paymentId === payment.id;
}
export async function acceptWebhook(
  payment: z.infer<typeof capturedPayment>,
  mode: "test" | "live",
) {
  const order = await findPaymentOrder(payment.order_id, mode);
  return order ? acceptPayment(order.id, payment) : false;
}
export async function notify(id: string) {
  const previousOrder = await get(idSchema.parse(id)),
    o = structuredClone(previousOrder),
    s = o.shipment;
  if (!s)
    return Response.json({ message: "Shipment not found." }, { status: 400 });
  const channels = (["email", "whatsapp"] as const).filter(
    (k) =>
      s[k] !== "Accepted" &&
      s[k] !== "No opt-in" &&
      (s[k] !== "Sending" || Date.now() - (s.attempt || 0) > 30000),
  );
  if (channels.length) {
    s.attempt = Date.now();
    channels.forEach((k) => (s[k] = "Sending"));
    if (!(await persistOrder(o, previousOrder))) return listOrders();
    await Promise.all(
      channels.map(async (k) => {
        const state = await sendShipping(o, k),
          attempt = s.attempt;
        for (let tries = 0; tries < 4; tries++) {
          const current = await get(id);
          if (current.shipment?.attempt !== attempt) return;
          const next = structuredClone(current);
          next.shipment![k] = state;
          if (await persistOrder(next, current)) return;
        }
      }),
    );
  }
  return listOrders();
}
export async function lookup(code: string, contact: string) {
  for (const o of await findTrackingOrders(code)) {
    if (o.payment && !o.payment.paidAt) continue;
    if (
      contact.trim().toLowerCase() === o.customer.email.toLowerCase() ||
      contact.replace(/[ ()-]/g, "").replace(/^\+91/, "") === o.customer.tel
    ) {
      const s = o.shipment;
      return {
        status: o.status,
        history: o.history,
        shipment: s ? { courier: s.courier, tracking: s.tracking } : undefined,
      };
    }
  }
}
