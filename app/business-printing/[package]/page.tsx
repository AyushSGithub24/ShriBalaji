import Link from "next/link";
import { notFound } from "next/navigation";
import StoreGrid from "@/components/store-grid";
import { printPackages } from "@/lib/print-packages";
import { catalogue } from "@/lib/stock";
import { shop } from "@/lib/store";

type Props = { params: Promise<{ package: string }> };

export async function generateMetadata({ params }: Props) {
  const { package: slug } = await params;
  const pack = printPackages.find((entry) => entry.id === slug);
  return {
    title: pack ? pack.title + " | Princorr" : "Print packages | Princorr",
  };
}

export default async function PackagePage({ params }: Props) {
  const { package: slug } = await params;
  const pack = printPackages.find((entry) => entry.id === slug);
  if (!pack) notFound();

  const products = await catalogue(shop);
  const items = pack.items.flatMap((item) =>
    products.filter((product) => product.slug === item),
  );
  return (
    <div className="sales-page package-page">
      <Link href="/business-printing" className="sales-text-link">
        ← Business &amp; Event Printing
      </Link>
      <h1>{pack.title}</h1>
      <p>{pack.description}</p>
      <p>
        Choose each product, personalise it and add it to the same bag. Open a
        product to see its price and options.
      </p>
      <StoreGrid list={items} groups={{}} heading="Choose your products" />
      <p className="sales-help">
        Made to order. Standard orders dispatch in 2–4 business days.{" "}
        <Link href="/shipping-policy">Shipping details</Link>
      </p>
    </div>
  );
}
