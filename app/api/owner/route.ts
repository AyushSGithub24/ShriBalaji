import { cloudEnabled, uploadObject } from "@/lib/cloud-store";
import { stock, putProduct } from "@/lib/stock";
import { notify, progress, listOrders, download } from "@/lib/orders";
import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual, randomUUID } from "node:crypto";
import {
  isOwner,
  ownerCookie as cookie,
  ownerSignature,
} from "@/lib/owner-session";
import { analyticsReport } from "@/lib/shop-analytics";
import { mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";
import sharp from "sharp";
import { designs } from "@/app/wallpaper/catalog";
import { artGroups } from "@/app/wallpaper/collections";
import {
  folder,
  file,
  read,
  save,
  secret,
  digest,
  live,
} from "@/lib/inventory";
import { featuredPrintLimit } from "@/lib/featured-prints";
const percent = z.number().int().min(1).max(90);
const settings = z.object({
  rates: z.array(z.number().min(1).max(100000)).length(4),
  tiers: z
    .array(z.object({ min: z.number().int().min(2).max(999), percent }))
    .max(20),
  coupons: z
    .array(
      z.object({
        code: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z0-9_-]{3,24}$/),
        percent,
      }),
    )
    .max(100),
});
const error = (message: string, status = 400) =>
  NextResponse.json({ message }, { status });
function authorized(req: NextRequest) {
  return isOwner(req.cookies.get(cookie)?.value);
}
export async function GET(req: NextRequest) {
  if (authorized(req)) {
    const q = req.nextUrl.searchParams;
    try {
      if (q.get("action") === "orders") return await listOrders();
      if (q.get("action") === "analytics") return await analyticsReport();
      if (q.get("action") === "download") return await download(q);
      if (q.get("action") === "products")
        return NextResponse.json(await stock(), {
          headers: { "Cache-Control": "no-store" },
        });
    } catch {
      return error("Unavailable", 404);
    }
  }
  return authorized(req)
    ? NextResponse.json(await read(), {
        headers: { "Cache-Control": "private, no-store" },
      })
    : error("Sign in to manage your shop.", 401);
}
export async function POST(req: NextRequest) {
  if (
    !req.headers.get("origin") ||
    new URL(req.headers.get("origin")!).host !== req.headers.get("host") ||
    req.headers.get("x-princorr") !== "admin"
  )
    return error("Invalid origin", 403);
  if (Number(req.headers.get("content-length")) > 13000000)
    return error("Use an image under 12 MB.");
  try {
    const action = req.nextUrl.searchParams.get("action");
    if (action === "logout") {
      const r = NextResponse.json({});
      r.cookies.set(cookie, "", {
        path: "/",
        maxAge: 0,
        httpOnly: true,
      });
      return r;
    }
    if (action === "login") {
      const key = secret();
      if (
        key.length < 24 ||
        !timingSafeEqual(digest(await req.text()), digest(key))
      )
        return error("Check your owner key.", 401);
      const time = String(Date.now() + 8 * 3600000),
        r = NextResponse.json(
          {},
          { headers: { "Cache-Control": "private, no-store" } },
        );
      r.cookies.set(cookie, time + "." + ownerSignature(time), {
        httpOnly: true,
        sameSite: "strict",
        secure: req.nextUrl.protocol === "https:",
        maxAge: 28800,
        path: "/",
      });
      r.headers.append(
        "Set-Cookie",
        cookie + "=; Path=/api/owner; Max-Age=0; HttpOnly",
      );
      return r;
    }
    if (!authorized(req)) return error("Session expired. Sign in again.", 401);
    const conflict = () =>
      error("Another change was saved. Refresh and try again.", 409);
    if (action === "retry") return await notify((await req.json()).id);
    if (action === "status") return await progress(await req.json());
    if (action === "featured-prints") {
      const { featured, version } = z
        .object({
          version: z.number().int(),
          featured: z.object({
            title: z.string().trim().min(1).max(45),
            enabled: z.boolean(),
            items: z.array(z.string().min(1).max(100)).max(featuredPrintLimit),
          }),
        })
        .parse(await req.json());
      const data = await read();
      if (data.version !== version) return conflict();
      if (featured.enabled && !featured.items.length)
        return error("Choose at least one print to show.");
      const { designs } = await live(Promise.resolve(data));
      if (
        new Set(featured.items).size !== featured.items.length ||
        featured.items.some(
          (slug) => !designs.some((print) => print.slug === slug),
        )
      )
        return error("Choose distinct prints from the wall-art catalogue.");
      await save({ ...data, featuredPrints: featured });
      return NextResponse.json(await read());
    }
    if (action === "home") {
      const f = z
        .object({
          version: z.number(),
          palette: z.enum(["indigo", "forest", "clay"]),
          features: z
            .array(
              z.object({
                id: z.string().regex(/^[a-z0-9-]{1,48}$/),
                label: z.string().trim().min(1).max(35),
                title: z.string().trim().min(1).max(45),
                active: z.boolean(),
                items: z.array(z.string().max(100)).max(1000),
              }),
            )
            .max(12),
        })
        .parse(await req.json());
      const data = await read();
      if (data.version !== f.version) return conflict();
      if (f.features.some((a) => a.active && !a.items.length))
        return error("Choose products first.");
      await save({ ...data, ...f });
      return NextResponse.json(await read());
    }
    if (action === "product") {
      const issue = await putProduct(await req.formData());
      if (issue) return error(issue);
    } else if (action === "settings") {
      const input = await req.json(),
        data = await read();
      if (input.version !== data.version) return conflict();
      const s = settings.parse(input);
      s.tiers.sort((a, b) => a.min - b.min);
      if (
        s.tiers.some(
          (v, i) =>
            i > 0 &&
            (v.min === s.tiers[i - 1].min ||
              v.percent <= s.tiers[i - 1].percent),
        ) ||
        new Set(s.coupons.map((c) => c.code)).size !== s.coupons.length
      )
        return error(
          "Use unique codes and increasing quantities and discounts.",
        );
      await save({ ...data, ...s });
    } else if (action === "upload") {
      const body = await req.formData(),
        image = body.get("image");
      const name = z.string().trim().min(1).max(80).parse(body.get("name"));
      const tags = z.array(z.string()).min(1).parse(body.getAll("tags"));
      if (
        !tags.some((t) => artGroups[0].groups.some((g) => g.slug === t)) ||
        tags.some(
          (t) =>
            !artGroups.some((a) =>
              a.groups.some((g) => g.material === undefined && g.slug === t),
            ),
        )
      )
        return error("Select at least one theme.");
      const description = z
        .string()
        .trim()
        .max(3000)
        .parse(body.get("description") || "");
      const editSlug = String(body.get("editSlug") || "");
      if (editSlug) {
        const data = await read();
        if (data.version !== Number(body.get("version"))) return conflict();
        if (![...designs, ...data.uploads].some((d) => d.slug === editSlug))
          return error("Choose an artwork.");
        await save({
          ...data,
          artEdits: {
            ...data.artEdits,
            [editSlug]: { name, description, tags },
          },
        });
        return NextResponse.json(await read());
      }
      if (!(image instanceof File) || image.size > 12000000)
        return error("Choose an image under 12 MB.");
      const raw = Buffer.from(await image.arrayBuffer());
      const pic = sharp(raw, { limitInputPixels: 50000000 });
      if (
        !["png", "jpeg", "webp"].includes((await pic.metadata()).format || "")
      )
        return error("Choose a PNG, JPEG or WebP.");
      const [full, small] = await Promise.all(
        [1600, 260].map((width) =>
          pic
            .clone()
            .rotate()
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 88 })
            .toBuffer(),
        ),
      );
      const data = await read();
      if (Number(body.get("version")) !== data.version) return conflict();
      const id = designs.length + data.uploads.length;
      const assetPrefix = cloudEnabled() ? randomUUID() : undefined;
      if (assetPrefix)
        await Promise.all([
          uploadObject("art/" + assetPrefix + "/original", raw),
          uploadObject("art/" + assetPrefix + "/full.webp", full),
          uploadObject("art/" + assetPrefix + "/small.webp", small),
        ]);
      else {
        mkdirSync(folder, { recursive: true });
        writeFileSync(file(id + ".original"), raw);
        writeFileSync(file(id + ".webp"), full);
        writeFileSync(file("small" + id + ".webp"), small);
      }
      data.uploads.push({
        assetPrefix,
        name,
        tags,
        slug:
          (name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .slice(0, 48) || "art") +
          "-" +
          randomUUID().slice(0, 8),
      });
      data.artEdits = {
        ...data.artEdits,
        [data.uploads.at(-1)!.slug]: { name, description, tags },
      };
      await save(data);
    } else return error("Unknown action");
    return NextResponse.json(await read());
  } catch {
    return error("Check your image, product fields and discount values.");
  }
}
