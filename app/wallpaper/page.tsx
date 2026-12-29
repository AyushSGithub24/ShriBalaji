import { Suspense } from "react";
import Gallery from "./gallery";
import Link from "next/link";
export const metadata = { title: "Wall art & posters | Princorr" };
export default function WallArt() {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-28 pb-20">
      <div className="flex items-center flex-wrap gap-5 justify-between mb-7">
        <div>
          <span className="eyebrow">Princorr / Print + décor</span>
          <h1 className="text-5xl font-bold tracking-tighter mt-2">Wall art</h1>
        </div>
        <Link className="pc-btn" href="/wallpaper/studio">
          Build a wall ↗
        </Link>
      </div>
      <Suspense fallback={<p>Loading prints…</p>}>
        <Gallery />
      </Suspense>
    </div>
  );
}
