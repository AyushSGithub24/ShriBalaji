import { designs, materials } from "./catalog";
export type Collection = {
  title: string;
  slug: string;
  ids: number[];
  material?: number;
};
function collection(
  title: string,
  ids: number[],
  material?: number,
): Collection {
  return {
    title,
    ids,
    material,
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  };
}
const ids = designs.map((d) => d.id);
export const artGroups = [
  {
    title: "Shop by theme",
    groups: [...new Set(designs.map((d) => d.category))].map((tag) =>
      collection(
        tag,
        designs.filter((d) => d.category === tag).map((d) => d.id),
      ),
    ),
  },
  {
    title: "Shop by format",
    groups: materials.map((m, i) => collection(m + " prints", ids, i)),
  },
  {
    title: "Art styles",
    groups: [
      collection("Japanese illustration", [0, 12, 13, 10]),
      collection("Photography", [1, 2, 4, 14, 15]),
      collection("Bold typography", [11, 1, 14]),
      collection("Minimal & modern", [9, 8, 0]),
      collection("Cinematic", [6, 4, 12]),
    ],
  },
  {
    title: "Rooms & gifts",
    groups: [
      collection("Anime room décor", [12, 10, 0, 13]),
      collection("Living room", [9, 2, 3, 14, 15]),
      collection("Bedroom", [4, 9, 8, 7]),
      collection("Study & workspace", [1, 11, 7, 14]),
      collection("Gifts for couples", [4, 2, 9]),
      collection("Gifts for fans", [5, 10, 6, 15]),
    ],
  },
];
export const collections = artGroups.flatMap((g) => g.groups);
export const collectionLink = (slug: string) => "/collections/" + slug;
export function artLink(id: number, m?: number, catalog = designs) {
  return (
    "/wallpaper/" +
    catalog[id].slug +
    (m === undefined ? "" : "?material=" + materials[m].toLowerCase())
  );
}
