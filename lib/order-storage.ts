import "server-only";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { cloudEnabled, sql } from "./cloud-store";
import { file, folder } from "./inventory";
import type { Order } from "./items";
import type { DeliveryAddress } from "./delivery-address";

const orderPath = (id: string) => file("order-" + id + ".json");
const localOrders = () =>
  existsSync(folder)
    ? readdirSync(folder)
        .filter((name) => /^order-[a-f0-9-]{36}\.json$/.test(name))
        .map((name) => JSON.parse(readFileSync(file(name), "utf8")) as Order)
    : [];

export async function findOrder(id: string): Promise<Order | undefined> {
  if (!cloudEnabled())
    return existsSync(orderPath(id))
      ? JSON.parse(readFileSync(orderPath(id), "utf8"))
      : undefined;
  const [result] =
    await sql()`SELECT body FROM princorr_orders WHERE id = ${id}::uuid`;
  return result?.body as Order | undefined;
}

export async function readOrders(since?: string): Promise<Order[]> {
  if (!cloudEnabled())
    return localOrders().filter(
      (order) =>
        !since ||
        order.created >= since ||
        (order.payment?.paidAt ?? "") >= since,
    );
  const rows = since
    ? await sql()`SELECT body FROM princorr_orders WHERE created_at >= ${since} OR paid_at >= ${since}`
    : await sql()`SELECT body FROM princorr_orders ORDER BY created_at DESC`;
  return rows.map((row) => row.body as Order);
}

export async function findPaymentOrder(
  providerId: string,
  mode: string,
): Promise<Order | undefined> {
  if (!cloudEnabled())
    return localOrders().find(
      (order) =>
        order.payment?.orderId === providerId && order.payment.mode === mode,
    );
  const [result] =
    await sql()`SELECT body FROM princorr_orders WHERE provider_order = ${providerId} AND body #>> '{payment,mode}' = ${mode}`;
  return result?.body as Order | undefined;
}

export async function findTrackingOrders(code: string): Promise<Order[]> {
  if (!cloudEnabled())
    return localOrders().filter((order) => order.id.startsWith(code));
  const rows =
    await sql()`SELECT body FROM princorr_orders WHERE tracking_code = ${code}`;
  return rows.map((row) => row.body as Order);
}

function placedOrders(id: string) {
  return localOrders()
    .filter(
      (order) =>
        order.customerAccountId === id &&
        (!order.payment || order.payment.paidAt),
    )
    .sort(
      (a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id),
    );
}

export async function customerOrderHistory(
  accountId: string,
  limit: number,
  offset: number,
  filter: "all" | "active" | "past" = "all",
): Promise<Order[]> {
  if (!cloudEnabled())
    return placedOrders(accountId)
      .filter(
        (order) =>
          filter === "all" ||
          (order.status === "Delivered") === (filter === "past"),
      )
      .slice(offset, offset + limit);
  const rows = await sql()`SELECT body FROM princorr_orders
    WHERE body ->> 'customerAccountId' IN (
      ${accountId}, (SELECT 'google:' || google_subject FROM users WHERE id::text = ${accountId})
    )
      AND (NOT (body ? 'payment') OR paid_at IS NOT NULL)
      AND (${filter}::text = 'all' OR (body ->> 'status' = 'Delivered') = (${filter}::text = 'past'))
    ORDER BY created_at DESC, id DESC LIMIT ${limit} OFFSET ${offset}`;
  return rows.map((row) => row.body as Order);
}

export async function customerDeliveryAddresses(
  accountId: string,
): Promise<DeliveryAddress[]> {
  const limit = 20;
  if (!cloudEnabled()) {
    const unique = new Map<string, DeliveryAddress>();
    for (const { customer } of placedOrders(accountId)) {
      const address: DeliveryAddress = {
        "postal-code": customer["postal-code"],
        "address-level2": customer["address-level2"],
        "address-level1": customer["address-level1"],
        "address-line1": customer["address-line1"],
        "address-line2": customer["address-line2"] ?? "",
      };
      const key = JSON.stringify(address);
      if (!unique.has(key)) unique.set(key, address);
      if (unique.size >= limit) break;
    }
    return [...unique.values()];
  }
  const rows = await sql()`SELECT address FROM (
    SELECT jsonb_build_object(
      'postal-code', body #>> '{customer,postal-code}',
      'address-level2', body #>> '{customer,address-level2}',
      'address-level1', body #>> '{customer,address-level1}',
      'address-line1', body #>> '{customer,address-line1}',
      'address-line2', coalesce(body #>> '{customer,address-line2}', '')
    ) AS address, max(created_at) AS last_used
    FROM princorr_orders
    WHERE body ->> 'customerAccountId' IN (
      ${accountId}, (SELECT 'google:' || google_subject FROM users WHERE id::text = ${accountId})
    )
      AND (NOT (body ? 'payment') OR paid_at IS NOT NULL)
    GROUP BY address
  ) AS addresses ORDER BY last_used DESC, address LIMIT ${limit}`;
  return rows.map((row) => row.address as DeliveryAddress);
}

export async function persistOrder(order: Order, previous?: Order) {
  const body = JSON.stringify(order);
  if (!cloudEnabled()) {
    const path = orderPath(order.id);
    const before = existsSync(path)
      ? JSON.parse(readFileSync(path, "utf8"))
      : undefined;
    if (JSON.stringify(before) !== JSON.stringify(previous)) return false;
    mkdirSync(folder, { recursive: true });
    const tmp = path + randomUUID();
    writeFileSync(tmp, body, { mode: 0o600 });
    renameSync(tmp, path);
    return true;
  }

  const rows = previous
    ? await sql()`UPDATE princorr_orders SET body = ${body}::jsonb
        WHERE id = ${order.id}::uuid AND body = ${JSON.stringify(previous)}::jsonb RETURNING id`
    : await sql()`INSERT INTO princorr_orders(id, body) VALUES (${order.id}::uuid, ${body}::jsonb) ON CONFLICT (id) DO NOTHING RETURNING id`;
  return rows.length === 1;
}
