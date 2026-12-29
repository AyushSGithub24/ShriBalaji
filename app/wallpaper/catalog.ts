export const designs = [
  ["Sunset Ronin", "Anime"],
  ["Ascend", "Motivation"],
  ["Alpine Drive", "Cars"],
  ["Divine Melody", "Devotional"],
  ["Under One Sky", "Couples"],
  ["Beyond the Boundary", "Cricket"],
  ["After Midnight", "Cinema"],
  ["Vision 2027", "Vision boards"],
  ["Front Row", "Fashion"],
  ["Blue Garden", "Interiors"],
  ["Violet Storm", "Anime"],
  ["Keep Going", "Motivation"],
  ["Crimson Ronin", "Anime"],
  ["Red Horizon", "Anime"],
  ["Peak Light", "Motivation"],
  ["Alpine Classic", "Cars"],
].map(([name, category], id) => ({
  name,
  category,
  id,
  slug: name.toLowerCase().replaceAll(" ", "-"),
}));
export const materials = ["Acrylic", "Metal", "Paper", "Sunboard"];
export const finishes = [
  "Glossy depth with a glass-like surface",
  "Smooth, rigid metal panel",
  "A lightweight matte print",
  "A lightweight rigid display board",
];
export const frames = ["Unframed", "Black", "Oak", "White"];
export const edges = ["transparent", "#191817", "#b58048", "#fffdf8"];
export const sizes = [9, 12, 18];
export const defaults = [1199, 999, 199, 465];
export function cost(
  material: number,
  size: number,
  frame: number,
  rates = defaults,
  shape = 0,
) {
  const print = Math.round(
    (rates[material] * sizes[size] ** 2) / [0.75, 1, 0.866, 1][shape] / 144,
  );
  const extra = Math.round([0, 199, 299, 199][frame] * [1, 1.5, 2][size]);
  return { print, extra, total: print + extra };
}
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");
export const asset = (id: number | string) =>
  Number(String(id).replace(/^small/, "")) >= designs.length
    ? "/api/art/" + id
    : "/princorr/" + id + ".webp";
