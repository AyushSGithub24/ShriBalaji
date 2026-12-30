export const wallSets = [
  {
    slug: "ronin-trio",
    name: "Ronin Trio",
    room: "space2",
    ids: [12, 0, 13],
    description: "Three Japanese-inspired prints in red and ink.",
  },
  {
    slug: "alpine-weekend",
    name: "Alpine Weekend",
    room: "space1",
    ids: [2, 14, 15],
    description: "Mountain roads and open horizons in warm, sunlit tones.",
  },
  {
    slug: "focus-mode",
    name: "Focus Mode",
    room: "space0",
    ids: [1, 11, 7],
    description:
      "A trio for your desk wall, with motivation and a vision board.",
  },
] as const;

export type WallSet = (typeof wallSets)[number];
export const setMaterial = 2;
export const setSize = 0;
