import "server-only";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import type { z } from "zod";
import { type Attribution, eventInput } from "./analytics-shared";
import { file, folder } from "./inventory";
import { cloudEnabled, sql } from "./cloud-store";
import { readOrders } from "./order-storage";

const day = (value: Date) => value.toISOString().slice(0, 10);
const logName = (date: string) => "traffic-" + date + ".jsonl";
type Event = z.infer<typeof eventInput>;
type Visit = {
  campaign: Attribution;
  pages: string[];
  product: boolean;
  bag: boolean;
  checkout: boolean;
  paid: boolean;
  cod: boolean;
};

export async function logEvent(event: Event) {
  if (cloudEnabled()) {
    await sql()`INSERT INTO princorr_traffic(body) VALUES (${JSON.stringify(event)}::jsonb)`;
    return;
  }
  mkdirSync(folder, { recursive: true });
  const log = file(logName(day(new Date())));
  if (existsSync(log) && statSync(log).size > 1024 * 1024) return;
  appendFileSync(log, JSON.stringify(event) + "\n", { mode: 0o600 });
}

export async function analyticsReport() {
  const cutoff = new Date(Date.now() - 29 * 86400000);
  const dates = Array.from({ length: 30 }, (_, index) =>
    day(new Date(cutoff.getTime() + index * 86400000)),
  );
  const visits = new Map<string, Visit>();
  const clicks = new Map<string, number>();
  const journeys = new Map<string, number>();
  function visit(data: Attribution) {
    const existing = visits.get(data.visit);
    if (existing) return existing;
    const row: Visit = {
      campaign: data,
      pages: [],
      product: false,
      bag: false,
      checkout: false,
      paid: false,
      cod: false,
    };
    visits.set(data.visit, row);
    return row;
  }
  const cloudEvents = cloudEnabled()
    ? (
        await sql()`SELECT body FROM princorr_traffic WHERE observed_on >= ${dates[0]}::date ORDER BY observed_on, id LIMIT 100000`
      )
        .map((row) => JSON.stringify(row.body))
        .join("\n")
    : null;
  for (const date of cloudEvents === null ? dates : [dates[0]]) {
    const path = file(logName(date));
    if (cloudEvents === null && !existsSync(path)) continue;
    for (const line of (cloudEvents ?? readFileSync(path, "utf8")).split(
      "\n",
    )) {
      if (!line) continue;
      try {
        const parsed = eventInput.safeParse(JSON.parse(line));
        if (!parsed.success) continue;
        const event = parsed.data;
        const row = visit(event);
        if (event.type === "bag") row.bag = true;
        if (event.type === "click" && event.target) {
          const key = event.page + " → " + event.target;
          clicks.set(key, (clicks.get(key) ?? 0) + 1);
        }
        if (event.type !== "view") continue;
        if (row.pages.length < 4 && row.pages.at(-1) !== event.page)
          row.pages.push(event.page);
        if (
          /^\/(product|awards|wallpaper)\/(?!studio$)[a-z0-9-]+$/.test(
            event.page,
          )
        )
          row.product = true;
        if (event.page === "/checkout") row.checkout = true;
      } catch {}
    }
  }
  let paidOrders = 0,
    codOrders = 0,
    revenue = 0;
  for (const order of await readOrders(dates[0])) {
    try {
      if (
        order.payment?.mode === "live" &&
        order.payment.paidAt &&
        order.payment.paidAt >= dates[0]
      ) {
        paidOrders++;
        revenue += order.bill.total;
        if (order.attribution) visit(order.attribution).paid = true;
      }
      if (order.method === "Cash on delivery" && order.created >= dates[0]) {
        codOrders++;
        if (order.attribution) visit(order.attribution).cod = true;
      }
    } catch {}
  }
  const campaigns = new Map<
    string,
    {
      visits: number;
      product: number;
      bag: number;
      checkout: number;
      paid: number;
      cod: number;
    }
  >();
  for (const row of visits.values()) {
    const { source, medium, campaign } = row.campaign;
    const group = [source, medium, campaign].join(" / ");
    const total = campaigns.get(group) ?? {
      visits: 0,
      product: 0,
      bag: 0,
      checkout: 0,
      paid: 0,
      cod: 0,
    };
    total.visits++;
    for (const stage of [
      "product",
      "bag",
      "checkout",
      "paid",
      "cod",
    ] as const) {
      if (row[stage]) total[stage]++;
    }
    campaigns.set(group, total);
    if (row.pages.length > 1) {
      const path = row.pages.join(" → ");
      journeys.set(path, (journeys.get(path) ?? 0) + 1);
    }
  }
  const ranked = (group: Map<string, number>) =>
    [...group].sort((a, b) => b[1] - a[1]).slice(0, 15);
  return Response.json(
    {
      visits: visits.size,
      paidOrders,
      codOrders,
      revenue,
      campaigns: [...campaigns]
        .sort((a, b) => b[1].visits - a[1].visits)
        .slice(0, 30),
      clicks: ranked(clicks),
      journeys: ranked(journeys),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
