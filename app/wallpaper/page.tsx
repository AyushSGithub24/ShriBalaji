import Gallery from "./gallery";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "Shop all wall art | Princorr" };

export default async function WallArt({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string; q?: string }>;
}) {
  const { collection, q } = await searchParams;
  return (
    <div className="discovery-shell discovery-index">
      <div className="catalogue-intro catalogue-all">
        <div>
          <h1>Shop all wall art</h1>
          <p>
            Browse individual prints and choose your material, size and finish.
          </p>
        </div>
        <Link className="discovery-outline" href="/collections">
          Browse by theme <ArrowRight size={17} />
        </Link>
      </div>
      <Gallery
        collection={typeof collection === "string" ? collection : undefined}
        query={typeof q === "string" ? q : ""}
      />
    </div>
  );
}
