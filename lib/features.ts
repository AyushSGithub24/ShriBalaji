export type Feature = {
  id: string;
  title: string;
  label: string;
  active: boolean;
  items: string[];
};
export const presets: Feature[] = [
  {
    id: "wall-decor",
    title: "Wall décor picks",
    label: "The home edit",
    active: true,
    items: ["blue-garden", "alpine-drive", "under-one-sky"],
  },
  {
    id: "trending",
    title: "Trending posters",
    label: "In the spotlight",
    active: true,
    items: ["violet-storm", "sunset-ronin", "crimson-ronin"],
  },
];
