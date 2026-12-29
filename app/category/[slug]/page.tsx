import { catalogue } from "@/lib/stock";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, getCategoryBySlug } from "@/lib/products";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    return {
      title: "Category Not Found | Princorr",
    };
  }

  return {
    title: `${category.name} | Princorr`,
    description: category.description,
    openGraph: {
      title: `${category.name} | Princorr`,
      description: category.description,
    },
  };
}

export function generateStaticParams() {
  return categories.map((category) => ({
    slug: category.slug,
  }));
}

import StoreGrid from "@/components/store-grid";
import { merchandise, sections } from "@/lib/store";
export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  if (!getCategoryBySlug(slug)) notFound();
  return (
    <StoreGrid
      section={slug}
      list={(await catalogue(merchandise)).filter((p) => p.section === slug)}
      groups={sections}
    />
  );
}
