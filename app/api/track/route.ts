import { lookup } from "@/lib/orders";
const limits = new Map<string, { until: number; n: number }>();
let windowEnds = 0;
let requests = 0;
export async function POST(req: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const time = Date.now();
  if (time >= windowEnds) {
    windowEnds = time + 60000;
    requests = 0;
  }
  if (++requests > 240)
    return Response.json(
      { message: "Try again in a minute." },
      { status: 429, headers },
    );
  try {
    const { order, contact } = await req.json(),
      code = String(order).trim().replace(/^#/, "").toLowerCase();
    if (
      /^[0-9a-f]{8}$/.test(code) &&
      typeof contact === "string" &&
      contact.length < 255
    ) {
      for (const [k, v] of limits) if (v.until < time) limits.delete(k);
      const entry = limits.get(code) || { until: time + 60000, n: 0 };
      if (limits.size >= 10000 || ++entry.n > 20)
        return Response.json(
          { message: "Try again in a minute." },
          { status: 429, headers },
        );
      limits.set(code, entry);
      const found = await lookup(code, contact);
      if (found) return Response.json(found, { headers });
    }
  } catch {}
  return Response.json(
    {
      message:
        "Check your order number and the phone or email used at checkout.",
    },
    { status: 404, headers },
  );
}
