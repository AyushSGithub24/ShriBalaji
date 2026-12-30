import Link from "next/link";
import { notFound } from "next/navigation";
import Gallery from "@/app/wallpaper/gallery";
import { collections } from "@/app/wallpaper/collections";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const collection = collections.find((group) => group.slug === slug);
  return { title: (collection?.title || "Poster collections") + " | Princorr" };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const group = collections.find((item) => item.slug === slug);
  if (!group) notFound();
  return (
    <div className="discovery-shell discovery-index">
      <Link className="discovery-back" href="/collections">
        ← All collections
      </Link>
      <div className="catalogue-intro">
        <h1>{group.title}</h1>
        <p>Shop prints in this collection.</p>
      </div>
      <Gallery
        collection={slug}
        query={typeof query.q === "string" ? query.q : ""}
        hideCollectionHeading
      />
    </div>
  );
}
