import { eventInput } from "@/lib/analytics-shared";
import { logEvent } from "@/lib/shop-analytics";

let count = 0;
let resets = 0;
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    new URL(origin).host !== req.headers.get("host") ||
    req.headers.get("x-princorr") !== "analytics"
  )
    return new Response(null, { status: 403 });
  if (Date.now() >= resets) {
    count = 0;
    resets = Date.now() + 60000;
  }
  if (++count > 900) return new Response(null, { status: 429 });
  try {
    if (Number(req.headers.get("content-length")) > 2048)
      return new Response(null, { status: 413 });
    const body = await req.text();
    if (body.length > 2048) return new Response(null, { status: 413 });
    const result = eventInput.safeParse(JSON.parse(body));
    if (!result.success) return new Response(null, { status: 400 });
    await logEvent(result.data);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 400 });
  }
}
