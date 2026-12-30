import { catalogue } from "@/lib/stock";
import type { Metadata, Viewport } from "next";
import ShopAnalytics from "@/components/shop-analytics";
import "./analytics.css";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";
import { Footer } from "@/components/footer";
import { Header } from "@/components/store-header";
import { merchandise, sections } from "@/lib/store";
import "./store.css";
import "./browse.css";
import "./brand.css";
import "./features.css";
import "./sales-paths.css";
import "./wall-discovery.css";
import { storefrontInventory } from "@/lib/inventory";
import "./commerce.css";
import { live } from "@/lib/inventory";
import { LiveCatalog } from "@/components/live-catalog";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Princorr | Wall art, signage & custom printing",
  description:
    "Transform your brand with premium signage, banners, acrylic displays, corporate stationery, and custom printing solutions. Professional design services available.",
  keywords: [
    "signage",
    "banners",
    "flex printing",
    "acrylic letters",
    "LED boards",
    "corporate stationery",
    "trophies",
    "certificates",
  ],

  openGraph: {
    title: "Princorr | Premium Signage & Printing Solutions",
    description:
      "Transform your brand with premium signage and printing solutions",
    type: "website",
  },
  icons: {
    icon: "/princorr/mark.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#f8f7f4",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const inventory = storefrontInventory();
  const [settings, liveCatalog, listings] = await Promise.all([
    inventory,
    live(inventory),
    catalogue(merchandise),
  ]);
  return (
    <html
      suppressHydrationWarning
      lang="en"
      data-palette={settings.palette || "indigo"}
    >
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {/* Header goes INSIDE the provider */}
          <LiveCatalog value={liveCatalog}>
            <Header list={listings} groups={sections} />

            {/* Main content area */}
            <main className="flex-1">{children}</main>

            {/* Footer goes INSIDE the provider */}
            <Footer />
          </LiveCatalog>

          <ShopAnalytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
