import { cloudEnabled, publicImage } from "@/lib/cloud-store";
import { file } from "@/lib/inventory";
import { readFile } from "node:fs/promises";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (/^[a-f0-9-]{36}\.webp$/.test(name))
    try {
      if (cloudEnabled()) return await publicImage("catalogue/" + name);
      return new Response(new Uint8Array(await readFile(file(name))), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public,max-age=86400",
        },
      });
    } catch {}
  return new Response(null, { status: 404 });
}
