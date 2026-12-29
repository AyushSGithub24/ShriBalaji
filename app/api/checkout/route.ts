import { record } from "@/lib/orders";
import { getUserSession } from "@/lib/session";
import { stock } from "@/lib/stock";
import { read } from "@/lib/inventory";
import { z } from "zod";
import { awards, calculate } from "@/lib/print-rates";
import { cost } from "@/app/wallpaper/catalog";
const count = z.number().int().min(1).max(999);
const option = z.number().int().min(0).max(3);
const order = z
  .array(
    z.union([
      z.object({
        slug: z.string().max(60),
        qty: count,
        width: z.number(),
        height: z.number(),
        paper: z.string(),
        stock: z.string(),
        finish: z.string(),
      }),
      z.object({ item: z.string(), qty: count }),
      z.object({ award: z.string(), qty: count }),
      z.object({
        shape: option.default(0),
        material: option,
        size: option.max(2),
        frames: z.array(option).min(1).max(12),
      }),
    ]),
  )
  .min(1)
  .max(100);
export async function POST(req: Request) {
  try {
    const sending = req.headers
      .get("content-type")
      ?.startsWith("multipart/form-data");
    if (
      sending &&
      (!req.headers.get("origin") ||
        new URL(req.headers.get("origin")!).host !== req.headers.get("host") ||
        req.headers.get("x-princorr") !== "checkout" ||
        Number(req.headers.get("content-length")) > 64000000)
    )
      return Response.json(
        { message: "Check the upload size and try again." },
        { status: 400 },
      );
    const form = sending ? await req.formData() : null;
    const body = form
        ? JSON.parse(String(form.get("payload")))
        : await req.json(),
      selections = order.parse(Array.isArray(body) ? body : body.lines),
      settings = await read();
    const copies = Array.isArray(body)
      ? selections.map(() => 1)
      : z.array(count).length(selections.length).parse(body.copies);
    const goods = await stock(settings);
    const matches = selections.map((line) => {
      if ("frames" in line) return null;
      const p = goods.find(
        (p) =>
          p.slug ===
          ("item" in line
            ? line.item
            : "award" in line
              ? line.award
              : line.slug),
      );
      if (
        !p ||
        ("item" in line
          ? p.kind !== "standard" || !p.price
          : "award" in line
            ? p.kind !== "award"
            : !p.card)
      )
        throw Error();
      return p;
    });
    let prints = 0,
      eligible = 0;
    const amounts = selections.map((line, i) => {
      if ("slug" in line)
        return (
          calculate(line, { [line.slug]: matches[i]!.card! }).amount * copies[i]
        );
      if ("item" in line || "award" in line)
        return matches[i]!.price * line.qty * copies[i];
      prints += line.frames.length * copies[i];
      const amount =
        copies[i] *
        line.frames.reduce(
          (a, f) =>
            a +
            cost(line.material, line.size, f, settings.rates, line.shape).total,
          0,
        );
      eligible += amount;
      return amount;
    });
    const quantity = selections.map(
      (s, i) => ("frames" in s ? s.frames.length : s.qty) * copies[i],
    );
    const deals = goods.flatMap((g) => {
      if (!g.tiers.length) return [];
      let units = 0,
        base = 0;
      matches.forEach((m, i) => {
        if (m === g) {
          units += quantity[i];
          base += amounts[i];
        }
      });
      const percent =
        g.tiers.filter((t) => units >= t.min).at(-1)?.percent || 0;
      return percent
        ? [
            {
              name: g.name,
              units,
              percent,
              amount: Math.round((base * percent) / 100),
            },
          ]
        : [];
    });
    const subtotal = amounts.reduce((a, b) => a + b, 0),
      tiers = settings.tiers,
      percent = tiers.filter((t) => t.min <= prints).at(-1)?.percent || 0,
      wall = Math.round((eligible * percent) / 100),
      bulk = wall + deals.reduce((a, d) => a + d.amount, 0),
      code = String(body.code || "")
        .trim()
        .toUpperCase(),
      coupon = settings.coupons.find((c) => c.code === code),
      discount = Math.round(((subtotal - bulk) * (coupon?.percent || 0)) / 100);
    const bill = {
      wall,
      deals,
      mode: "preview",
      amounts,
      subtotal,
      bulk,
      percent,
      prints,
      next: tiers.find((t) => t.min > prints),
      code: coupon?.code || "",
      discount,
      total: subtotal - bulk - discount,
    };
    if (!form) return Response.json(bill);
    if (
      JSON.stringify(bill) !== JSON.stringify(body.bill) ||
      settings.version !== (await read()).version
    )
      return Response.json(
        { message: "Prices changed. Review the new amount." },
        { status: 409 },
      );
    const descriptions = z
      .array(z.string().min(1).max(6000))
      .length(selections.length)
      .parse(body.descriptions);
    return await record(
      form,
      bill,
      selections.map((selection, i) => ({
        selection,
        description: descriptions[i],
        name: matches[i]?.name || "Wall art",
        quantity: quantity[i],
        copies: copies[i],
        amount: amounts[i],
        files: [],
      })),
      (await getUserSession())?.userId,
    );
  } catch {
    return Response.json(
      {
        message:
          "Check the customer details, options and file formats. Use JPG, PNG, WebP or PDF.",
      },
      { status: 400 },
    );
  }
}
