export const featuredPrintLimit = 4;

export type FeaturedPrintSettings = {
  title: string;
  enabled: boolean;
  items: string[];
};

export const defaultFeaturedPrints: FeaturedPrintSettings = {
  title: "Featured prints",
  enabled: true,
  items: ["sunset-ronin", "alpine-drive", "beyond-the-boundary", "blue-garden"],
};
