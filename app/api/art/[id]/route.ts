import { readFile } from "node:fs/promises";
import { cloudEnabled, publicImage } from "@/lib/cloud-store";
import { file, read } from "@/lib/inventory";
import { designs } from "@/app/wallpaper/catalog";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const match = /^(small)?(\d{1,8})$/.exec(id);
  if (match && Number(match[2]) < designs.length && cloudEnabled()) {
    try {
      return await publicImage("art/builtin/" + id + ".webp");
    } catch {
      return new Response(null, { status: 404 });
    }
  }
  const art = match
    ? (await read()).uploads[Number(match[2]) - designs.length]
    : undefined;
  if (match && art) {
    try {
      if (cloudEnabled())
        return await publicImage(
          "art/" +
            (art.assetPrefix
              ? art.assetPrefix + "/" + (match[1] ? "small.webp" : "full.webp")
              : id + ".webp"),
        );
      return new Response(new Uint8Array(await readFile(file(id + ".webp"))), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch {}
  }
  return new Response(null, { status: 404 });
}
