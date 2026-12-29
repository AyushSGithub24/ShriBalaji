import { stock } from "@/lib/stock";
import Standard from "@/components/standard";
import PrintEditor from "@/components/print-editor";
import { rates } from "@/lib/print-rates";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { getAllProducts, getProductBySlug } from "@/lib/products";
import { ProductConfigurator } from "@/components/product-configurator";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = (await stock()).find(
    (p) => p.slug === slug && p.kind !== "award",
  );
  const product = item
    ? {
        ...getProductBySlug(slug)!,
        name: item.name,
        description: item.description,
        categorySlug: item.section,
      }
    : undefined;

  if (!product) {
    return {
      title: "Product Not Found | Princorr",
    };
  }

  return {
    title: `${product.name} | Princorr`,
    description: product.description,
    openGraph: {
      title: `${product.name} - ${product.categorySlug} | Princorr`,
      description: product.description,
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const item = (await stock()).find(
    (p) => p.slug === slug && p.kind !== "award",
  );
  const product = item
    ? {
        ...getProductBySlug(slug)!,
        name: item.name,
        description: item.description,
        categorySlug: item.section,
      }
    : undefined;

  if (!product) {
    notFound();
  }

  if (!item) notFound();
  if (item.kind === "standard" && item.price > 0) return <Standard p={item} />;
  if (item.card)
    return (
      <PrintEditor
        key={slug}
        card={item.card}
        tiers={item.tiers}
        packSize={item.pack}
        slug={slug}
        name={product.name}
        description={product.description}
        category={product.categorySlug}
      />
    );
  const images = [item.image];

  return (
    <>
      <main className="pt-20">
        {/* Breadcrumb */}
        <div className="border-b border-border">
          <div className="mx-auto max-w-7xl px-4 lg:px-8 py-4">
            <nav className="flex items-center gap-2 text-sm">
              <Link
                href="/"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Home
              </Link>
              <span className="text-muted-foreground">/</span>
              <Link
                href={`/category/${product.categorySlug}`}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {product.category}
              </Link>
              <span className="text-muted-foreground">/</span>
              <span className="text-foreground">{product.name}</span>
            </nav>
          </div>
        </div>

        {product.slug === "trophies" && (
          <Link
            className="mx-auto block max-w-7xl px-6 pt-5 font-bold text-accent"
            href="/awards/crystal-star"
          >
            Personalise a trophy with your name →
          </Link>
        )}
        <section className="py-6 lg:py-9">
          <div className="mx-auto max-w-7xl px-4 lg:px-8">
            <Link
              href={`/category/${product.categorySlug}`}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors lg:hidden"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to {product.category}
            </Link>

            <ProductConfigurator
              product={{ ...product, filters: item.filters }}
              images={images}
            />
          </div>
        </section>
      </main>
    </>
  );
}
