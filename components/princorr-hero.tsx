import Link from "next/link";
import { ArrowRight } from "lucide-react";
export function Hero() {
  return (
    <section className="lead">
      <div>
        <span className="eyebrow">Princorr &nbsp; / &nbsp; Print + décor</span>
        <h1>
          Your wall,
          <br />
          your <em>world.</em>
        </h1>
        <p className="text-muted-foreground max-w-sm leading-relaxed">
          Choose your artwork, try a frame and see it in your room before you
          order.
        </p>
        <div className="mt-7 flex gap-5 items-center flex-wrap">
          <Link className="pc-btn" href="/wallpaper">
            Shop prints <ArrowRight size={18} />
          </Link>
          <Link
            className="text-sm font-bold underline underline-offset-4"
            href="/wallpaper/studio"
          >
            Build a wall
          </Link>
        </div>
        <Link href="#categories" className="inline-block text-sm mt-6">
          Explore business printing ↓
        </Link>
      </div>
      <img
        src="/princorr/room.webp"
        sizes="(max-width:760px) 100vw,57vw"
        srcSet="/princorr/room-mobile.webp 760w, /princorr/room.webp 1536w"
        width={1536}
        height={1024}
        fetchPriority="high"
        alt="Three art prints above a leather sofa"
      />
    </section>
  );
}
