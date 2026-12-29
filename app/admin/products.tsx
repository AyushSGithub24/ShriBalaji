"use client";
import { useEffect, useState } from "react";
import { sections } from "@/lib/store";
import { type Goods, label, linkFor } from "@/lib/items";
import { Plus, Trash2 } from "lucide-react";
const templates = {
  standard: "Standard · per piece",
  banner: "Banner / vinyl · per sq ft",
  sign: "Signage · per sq ft",
  award: "Personalised award",
  certificate: "Certificate",
  cards: "Visiting cards · per pack",
};
function create(kind: Goods["kind"]): Goods {
  const p: Goods = {
    name: "",
    slug: "",
    section:
      kind === "award"
        ? "recognition-events"
        : kind === "certificate" || kind === "cards"
          ? "corporate-stationery"
          : "outdoor-signage",
    image: "",
    price: 0,
    kind,
    description: "",
    material: "Standard",
    filters: [],
    pack: 100,
    tiers: [],
  };
  if (kind !== "standard" && kind !== "award")
    p.card = {
      kind,
      basis:
        kind === "certificate" ? "piece" : kind === "cards" ? "pack" : "area",
      stock: { Standard: 1 },
      finish: { Matte: 0 },
      width: kind === "cards" ? 3.5 : kind === "certificate" ? 11.69 : 36,
      height: kind === "cards" ? 2 : kind === "certificate" ? 8.27 : 24,
      minimum: 0,
    };
  return p;
}
type Props = {
  version: number;
  run: (action: string, body: BodyInit) => Promise<void>;
  busy: boolean;
};
export default function Products({ version, run, busy }: Props) {
  const [all, set] = useState<Goods[]>([]),
    [p, edit] = useState<Goods | null>(null),
    [q, search] = useState(""),
    [error, warn] = useState("");
  useEffect(() => {
    fetch("/api/owner?action=products", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data)) throw Error();
        set(data);
        edit(data[0]);
      })
      .catch(() => warn("Refresh and sign in again."));
  }, [version]);
  function select(item: Goods) {
    edit(item);
    warn("");
    if (innerWidth < 800)
      requestAnimationFrame(() =>
        document
          .querySelector(".edit-goods")
          ?.scrollIntoView({ block: "start" }),
      );
  }
  return (
    <div className="ops">
      <div className="spread">
        <h2>Products · {all.length}</h2>
        <button
          className="new-product"
          onClick={() => select(create("standard"))}
        >
          <Plus size={16} />
          New product
        </button>
      </div>
      <div className="ops-grid">
        <div className="sheet">
          <input
            type="search"
            placeholder="Search products or materials"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className="records">
            {all
              .filter((g) =>
                [
                  g.name,
                  g.material,
                  g.description,
                  sections[g.section],
                  ...Object.keys(g.card?.stock || {}),
                ]
                  .join(" ")
                  .toLowerCase()
                  .includes(q.trim().toLowerCase()),
              )
              .map((g) => (
                <button
                  key={g.slug}
                  aria-pressed={p?.slug === g.slug}
                  onClick={() => select(g)}
                >
                  <img src={g.image} loading="lazy" alt="" />
                  <b>{g.name}</b>
                  <small>{label(g)}</small>
                </button>
              ))}
          </div>
        </div>
        {p && (
          <form
            className="sheet edit-goods"
            key={JSON.stringify(p)}
            onSubmit={async (e) => {
              e.preventDefault();
              warn("");
              const form = new FormData(e.currentTarget),
                str = (s: string) => String(form.get(s) || "").trim();
              function pairs(k: string) {
                const names = form.getAll(k).map((n) => String(n).trim());
                if (
                  names.some((n) => !n) ||
                  names.length !== new Set(names).size
                )
                  throw Error("Give each material and finish a unique name.");
                return Object.fromEntries(
                  names.map((n, i) => [n, Number(form.getAll(k + "Price")[i])]),
                );
              }
              try {
                const card = p.card
                  ? {
                      ...p.card,
                      width: +str("width"),
                      height: +str("height"),
                      minimum: +str("minimum"),
                      stock: pairs("stock"),
                      finish: pairs("finish"),
                    }
                  : undefined;
                const tiers = form.getAll("min").map((m, i) => ({
                  min: Number(m),
                  percent: Number(form.getAll("percent")[i]),
                }));
                const filters =
                  p.kind === "standard"
                    ? form.getAll("option").map((n, i) => ({
                        label: String(n),
                        options: String(form.getAll("values")[i])
                          .split(",")
                          .map((x) => x.trim())
                          .filter(Boolean),
                      }))
                    : p.filters;
                const body = new FormData();
                body.set("version", String(version));
                body.set("image", form.get("image")!);
                body.set(
                  "product",
                  JSON.stringify({
                    ...p,
                    name: str("name"),
                    description: str("description"),
                    section: str("section"),
                    material: str("material") || p.material,
                    price: +str("price"),
                    pack: +str("pack") || p.pack,
                    tiers,
                    card,
                    filters,
                  }),
                );
                await run("product", body);
                window.scrollTo(0, 0);
              } catch (e) {
                warn(String(e));
              }
            }}
          >
            <div className="spread">
              <h2>{p.slug ? "Edit product" : "New product"}</h2>
              {p.slug && (
                <a href={linkFor(p)} target="_blank">
                  View product ↗
                </a>
              )}
            </div>
            {!p.slug && (
              <label>
                Product type
                <select
                  value={p.kind}
                  onChange={(e) =>
                    edit(create(e.target.value as Goods["kind"]))
                  }
                >
                  {Object.entries(templates).map(([k, t]) => (
                    <option key={k} value={k}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="fields">
              <label>
                Product name
                <input
                  required
                  name="name"
                  defaultValue={p.name}
                  maxLength={100}
                />
              </label>
              <label>
                Department
                <select name="section" defaultValue={p.section}>
                  {Object.entries(sections)
                    .filter(([k]) => k !== "prints")
                    .map(([k, t]) => (
                      <option key={k} value={k}>
                        {t}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <label>
              Description
              <textarea
                name="description"
                rows={3}
                maxLength={4000}
                defaultValue={p.description}
              />
            </label>
            <label>
              Product image · JPG, PNG or WebP
              <input
                name="image"
                required={!p.image}
                type="file"
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            {!p.card ? (
              <>
                <div className="fields">
                  <label>
                    Material
                    <input name="material" required defaultValue={p.material} />
                  </label>
                  <label>
                    Price per piece (₹)
                    <input
                      name="price"
                      required
                      type="number"
                      min={p.slug && !p.price ? 0 : 1}
                      step="1"
                      defaultValue={p.price}
                    />
                  </label>
                </div>
                {p.slug && !p.price && (
                  <p>
                    This item uses quotes. Enter a price to enable direct
                    checkout.
                  </p>
                )}
                {p.kind === "standard" && (
                  <Rows
                    title="Product options"
                    initial={p.filters.length}
                    render={(i) => (
                      <>
                        <input
                          placeholder="Option name"
                          required
                          name="option"
                          defaultValue={p.filters[i]?.label}
                        />
                        <input
                          placeholder="Choices, comma separated"
                          required
                          name="values"
                          defaultValue={p.filters[i]?.options.join(", ")}
                        />
                      </>
                    )}
                  />
                )}
              </>
            ) : (
              <>
                <h3>
                  Pricing ·{" "}
                  {p.card.basis === "area"
                    ? "per square foot"
                    : p.card.basis === "pack"
                      ? "per pack"
                      : "per A4 certificate"}
                </h3>
                <div className="fields">
                  {(["width", "height", "minimum"] as const).map((k) => (
                    <label
                      hidden={p.kind === "certificate" && k !== "minimum"}
                      key={k}
                    >
                      {k === "minimum"
                        ? "Minimum charge (₹)"
                        : "Default " + k + " (in)"}
                      <input
                        name={k}
                        type="number"
                        min={k === "minimum" ? 0 : 1}
                        max={k === "minimum" ? 1000000 : 480}
                        required
                        step="0.01"
                        defaultValue={p.card![k]}
                      />
                    </label>
                  ))}
                  {p.kind === "cards" && (
                    <label>
                      Cards per pack
                      <input
                        required
                        type="number"
                        name="pack"
                        min={1}
                        defaultValue={p.pack}
                      />
                    </label>
                  )}
                </div>
                {(["stock", "finish"] as const).map((k) => {
                  const entries = Object.entries(p.card![k]);
                  return (
                    <Rows
                      key={k}
                      title={
                        k === "stock"
                          ? "Materials · price (₹)"
                          : "Finishes · extra charge (₹)"
                      }
                      initial={entries.length}
                      required
                      render={(i) => (
                        <>
                          <input
                            required
                            name={k}
                            placeholder="Name"
                            defaultValue={entries[i]?.[0]}
                          />
                          <input
                            required
                            type="number"
                            min={k === "stock" ? 1 : 0}
                            step=".01"
                            name={k + "Price"}
                            placeholder="₹"
                            defaultValue={entries[i]?.[1]}
                          />
                        </>
                      )}
                    />
                  );
                })}
              </>
            )}
            <Rows
              title={
                "Bulk discounts · minimum " +
                (p.kind === "cards" ? "packs" : "quantity") +
                " / % off"
              }
              initial={p.tiers.length}
              render={(i) => (
                <>
                  <input
                    required
                    name="min"
                    type="number"
                    min={2}
                    placeholder="Quantity"
                    defaultValue={p.tiers[i]?.min}
                  />
                  <input
                    required
                    name="percent"
                    type="number"
                    min={1}
                    max={90}
                    placeholder="% off"
                    defaultValue={p.tiers[i]?.percent}
                  />
                </>
              )}
            />
            <small>
              Matching items in the bag count together. The highest eligible
              discount applies before any coupon.
            </small>
            {error && <p role="alert">{error}</p>}
            <button className="buy" disabled={busy}>
              {busy ? "Saving…" : "Save product"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
function Rows({
  title,
  initial,
  render,
  required,
}: {
  title: string;
  initial: number;
  render: (n: number) => React.ReactNode;
  required?: boolean;
}) {
  const [rows, set] = useState(Array.from({ length: initial }, (_, i) => i)),
    [next, inc] = useState(initial);
  return (
    <fieldset>
      <legend>{title}</legend>
      {rows.map((i) => (
        <div className="goods-row" key={i}>
          {render(i)}
          <button
            type="button"
            aria-label={"Remove " + title}
            disabled={required && rows.length === 1}
            onClick={() => set(rows.filter((n) => n !== i))}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="add-row"
        onClick={() => {
          set([...rows, next]);
          inc(next + 1);
        }}
      >
        <Plus size={15} />
        Add {title.split(" ·")[0].toLowerCase()}
      </button>
    </fieldset>
  );
}
