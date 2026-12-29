import Link from "next/link";
import { ArrowRight } from "lucide-react";
import StoreGrid from "@/components/store-grid";
import { catalogue } from "@/lib/stock";
import { sections, shop } from "@/lib/store";
import { printPackages } from "@/lib/print-packages";

export const metadata = {
  title: "Business & event printing | Princorr",
  description:
    "Shop custom banners, vinyl, visiting cards, certificates, awards and signs.",
};

const departments = {
  "outdoor-signage": "Banners, vinyl & signs",
  "corporate-stationery": "Cards & certificates",
  "recognition-events": "Awards & events",
  "premium-acrylic": sections["premium-acrylic"],
  "interior-decor": sections["interior-decor"],
};

export default async function BusinessPrinting() {
  const products = (await catalogue(shop)).filter(
    (product) => product.section !== "prints",
  );
  return (
    <div className="sales-page business-page">
      <section className="sales-hero">
        <div>
          <h1>Business & event printing</h1>
          <p>
            Print your branding on banners, vinyl and visiting cards.
            Personalise awards and certificates for your next event.
          </p>
          <a className="sales-action" href="#print-products">
            Shop print products <ArrowRight size={18} />
          </a>
          <Link className="sales-text-link" href="/contact">
            Help with a custom order
          </Link>
        </div>
        <img
          src="/princorr/flex-banners.webp"
          alt="Custom printed banner"
          width="420"
          height="420"
        />
      </section>

      <nav aria-label="Print categories" className="sales-shortcuts">
        {Object.entries(departments).map(([slug, name]) => (
          <Link key={slug} href={"/category/" + slug}>
            {name} <ArrowRight size={16} />
          </Link>
        ))}
      </nav>

      <section className="sales-packages">
        <h2>Print for an occasion</h2>
        <div>
          {printPackages.map((pack) => (
            <Link href={"/business-printing/" + pack.id} key={pack.id}>
              <img
                src={products.find((p) => p.slug === pack.items[0])?.image}
                alt=""
                width="420"
                height="420"
                loading="lazy"
              />
              <div>
                <h3>{pack.title}</h3>
                <p>{pack.description}</p>
                <b>
                  See products <ArrowRight size={16} />
                </b>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <StoreGrid
        id="print-products"
        list={products}
        groups={departments}
        heading="Shop print products"
      />
      <p className="sales-help">
        Made to order. Standard orders dispatch in 2–4 business days.{" "}
        <Link href="/shipping-policy">Shipping details</Link>
      </p>
    </div>
  );
}
