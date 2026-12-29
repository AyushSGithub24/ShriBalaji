import { Box, Layers, Truck, PackageCheck, Plus } from "lucide-react";
import Link from "next/link";
import { Shipping, Replacements } from "./policies";
const notes: Record<string, string> = {
  Clear: "Transparent acrylic keeps the background visible.",
  Frosted: "A hazy finish softens reflections and obscures detail behind it.",
  Colored: "Tinted or opaque sheet for a stronger colour effect.",
  Mirror: "A reflective acrylic face that creates a mirror effect.",
  "Matte Laminated": "A protective film with a low-glare surface.",
  "Gloss Laminated": "A shiny protective film that brings out contrast.",
  "Soft Touch": "A smooth, velvety coating.",

  Acrylic:
    "A smooth, glossy panel that makes colours look vivid. Reflections are more visible near bright windows.",
  Metal: "A rigid panel with a sleek surface for bold graphics or photography.",
  Paper:
    "A flexible matte print with little glare. Choose this for a frame or a gallery you change often.",
  Sunboard:
    "A lightweight, rigid foam board. It gives a flat display without the weight of a metal panel.",
  "Clear crystal":
    "A transparent award with polished edges that catch the light.",
  "Wood & gold":
    "A walnut-style plaque with a dark face and gold-coloured trim for high contrast.",
  "Blue glass":
    "A circular blue glass award with a translucent edge and light lettering.",
  "Normal flex":
    "Flexible banner material for event promotions and temporary displays.",
  "Star flex":
    "A heavier banner option for a more substantial hanging display.",
  "Vinyl on Sunboard":
    "A printed vinyl sheet applied to a lightweight rigid panel.",
  "Backlit flex":
    "A translucent sheet for a sign with a light source behind it.",
  Vinyl: "A smooth printable film for graphics and signage.",
  Canvas: "A woven surface that adds texture to photographs and illustrations.",
  Flex: "A flexible sheet for hanging banners and backdrops.",
  Mesh: "A perforated sheet that lets air pass through. Fine details can look softer.",
  Fabric:
    "A textile backdrop that folds for transport and softens reflections.",
  ACP: "Aluminium composite panel. Two thin aluminium faces sandwich a lightweight core for a flat, rigid sign.",
  Backlit: "Lights behind the face illuminate the design.",
  "Edge lit": "Light enters along the edges of a panel.",
  "Neon flex": "Flexible tubing follows the outline of lettering and graphics.",
  "Pixel LED": "Individual points of light form a pattern or display.",
  "SS 304": "General-purpose stainless steel for a clean engraved finish.",
  "SS 316": "Stainless steel with greater corrosion resistance than grade 304.",
  "Mirror finish": "Highly polished steel with a reflective surface.",
  MDF: "A dense wood-fibre board with a smooth surface.",
  "Foam Board": "A lightweight board for flat indoor displays.",
  "Radium Vinyl":
    "A reflective vinyl film that catches light directed at the sign.",
  "Glow Film": "Film that stores light and gives off a glow in darkness.",
  Phosphorescent:
    "A surface that releases stored light after exposure to a light source.",
  "Self-Adhesive": "A peel-and-stick backing for smooth surfaces.",
  Aluminum: "Light, rigid metal with a clean finish.",
  PVC: "A lightweight plastic that can be cut into shaped letters.",
  Brass: "A heavier metal with a warm gold tone.",
  Wood: "A natural-looking finish with visible grain.",
  Glass: "A transparent, reflective surface with more weight than acrylic.",
  Polycarbonate: "A clear plastic with high impact resistance.",
  Cork: "A textured surface for pushpins.",
  Felt: "A soft surface for pinning notes and pictures.",
  Crystal: "Transparent material with polished, light-catching edges.",
  Resin: "A moulded material suited to detailed shapes.",
  Plastic: "A lightweight option for everyday use.",
  "Plain Frost": "A uniform hazy finish for added privacy.",
  "Etched Pattern": "A decorative pattern with a frosted appearance.",
  "Custom Design": "A pattern or graphic based on your artwork.",
  Matte: "Reduces surface reflections.",
  Glossy: "A reflective finish that gives colours a polished look.",
  Metallic: "A film with a metal-like sheen.",
  Reflective: "A film that reflects directed light back towards its source.",
  Magnetic: "Accepts magnets as well as dry-erase writing.",
  "Non-Magnetic":
    "A writing surface for dry-erase markers without magnetic attachment.",
  "UV print": "Ink is cured directly on the surface with UV light.",
  "Vinyl print": "Printed film applied to the face of the board.",
  "Raised lettering":
    "Letters stand proud of the board for a dimensional effect.",
  "Reinforced edges": "Extra support at the edges of the banner.",
  Hemmed: "Folded edges give the print a more finished border.",
  Eyelets: "Reinforced holes for hanging.",
  "Print only": "The printed sheet without finishing hardware.",
  "Matte laminated": "A protective film with a low-glare surface.",
  "Spot UV": "A glossy coating on selected details.",
  "Soft touch": "A smooth, velvety finish.",
  Standard: "The base print without an added finish.",
  Static: "A constant lighting effect.",
  Dimmable: "Adjustable brightness.",
  RGB: "Red, green and blue lights combine to create different colours.",
  "Surface etch": "A shallow mark at the surface of the steel.",
  "Deep engraving": "Recessed lettering with more depth.",
  "Gold fill": "Gold-coloured detailing in the engraving.",
  Uncoated: "Paper without a glossy coating, suitable for writing on.",
};
export const wallOptions = ["Acrylic", "Metal", "Paper", "Sunboard"];
const artwork: Record<string, string> = {
  "Sunset Ronin":
    "A lone swordsman beneath a red sun, framed by flowering branches.",
  Ascend: "A sunrise over snow-covered peaks with a bold typographic headline.",
  "Alpine Drive":
    "An orange sports car on a mountain road in a vintage Italian travel-poster style.",
  "Divine Melody": "A teal and gold portrait of Krishna playing the flute.",
  "Under One Sky":
    "Two silhouettes beneath a pink sunset and a star-filled sky.",
  "Beyond the Boundary": "A batter in blue against sweeping strokes of colour.",
  "After Midnight": "A rain-soaked city portrait lit by red neon.",
  "Vision 2027":
    "A collage of travel, everyday rituals and goals for the year ahead.",
  "Front Row": "A fashion cover with monochrome photography and a red accent.",
  "Blue Garden": "A cobalt botanical cutout on a warm ivory background.",
  "Violet Storm":
    "A close-up anime portrait with silver hair and violet lightning.",
  "Keep Going": "A two-word reminder in black type on textured orange.",
  "Crimson Ronin":
    "A windblown red scarf and a rising sun in a Japanese-inspired illustration.",
  "Red Horizon": "A black ink warrior silhouetted against a red sun.",
  "Peak Light": "Snowy peaks in warm sunlight with tall white lettering.",
  "Alpine Classic": "An orange coupe on a winding mountain road.",
};
export function artCopy(name: string) {
  return (
    (artwork[name] || name + ".") +
    " Choose a size and material, then add a frame if you like. Room previews show approximate scale."
  );
}
export default function ProductGuide({
  description,
  options,
  active = "",
  extra = "",
}: {
  description: string;
  options: string[];
  active?: string;
  extra?: string;
}) {
  const paper = options.some((x) => x.includes("GSM"));
  const rows = options.filter((x) => notes[x]);
  const group = [...new Set(rows)].sort(
    (a, b) => Number(b === active) - Number(a === active),
  );
  const entries = [
    { name: "Product details", icon: Box, body: <p>{description}</p> },
    {
      name: "Materials & finishes",
      icon: Layers,
      body: (
        <>
          {paper && (
            <p>
              <strong>GSM means grams per square metre.</strong> Higher numbers
              mean heavier paper. Choose lighter stock for handouts and heavier
              stock for a stiffer, more substantial print. Available weights
              include {options.filter((x) => x.includes("GSM")).join(", ")}.
              {active.includes("GSM") && " Selected weight: " + active + "."}
            </p>
          )}
          {options.some((x) => x.includes("DPI")) && (
            <p>
              DPI means dots per inch. Higher settings can show finer detail
              when the source image has enough resolution.
            </p>
          )}
          {extra && <p>{extra}</p>}
          <dl>
            {group.map((x) => (
              <div key={x}>
                <dt>
                  {x}
                  {x === active && <small>Selected</small>}
                </dt>
                <dd>{notes[x]}</dd>
              </div>
            ))}
          </dl>
        </>
      ),
    },
    {
      name: "Shipping & delivery",
      icon: Truck,
      body: (
        <>
          <Shipping />
          <Link href="/shipping-policy">Full shipping policy ↗</Link>
        </>
      ),
    },
    {
      name: "Replacement policy",
      icon: PackageCheck,
      body: (
        <>
          <Replacements />
          <Link href="/replacement-policy">Full replacement policy ↗</Link>
        </>
      ),
    },
  ];
  return (
    <div className="product-guide">
      {entries.map(({ name, icon: Icon, body }) => (
        <details key={name}>
          <summary>
            <Icon size={18} />
            {name}
            <Plus size={17} />
          </summary>
          <div>{body}</div>
        </details>
      ))}
    </div>
  );
}
