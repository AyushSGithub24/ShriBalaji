"use client";
import { useCatalog } from "@/components/live-catalog";
import ProductGuide, { wallOptions, artCopy } from "@/components/product-guide";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
function MaterialQuery({ choose }: { choose: (i: number) => void }) {
  const p = useSearchParams();
  useEffect(() => {
    const id = materials.findIndex(
      (m) => m.toLowerCase() === p.get("material"),
    );
    if (id >= 0) choose(id);
  }, [p, choose]);
  return null;
}
import { useEffect, useRef, useState } from "react";
import { addItem } from "@/components/shop-bag";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Scan,
  Upload,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
} from "lucide-react";
import {
  asset,
  cost,
  edges,
  finishes,
  frames,
  materials,
  money,
  sizes,
} from "./catalog";
const Viewer = dynamic(() => import("./viewer"), {
  ssr: false,
  loading: () => <p>Loading 3D preview…</p>,
});
const rooms = ["Home corner", "Living room", "Bedroom", "Console", "Artwork"];
const pictures = ["corner", "space0", "space1", "space2"];
const shapes = ["Portrait", "Square", "Hexagon", "Diamond"];
const plans: [string, number[], number?][] = [
  ["Solo", [1]],
  ["Pair", [2]],
  ["Trio", [3]],
  ["Four across", [4]],
  ["Grid", [2, 2]],
  ["Pyramid", [1, 2]],
  ["Crown", [2, 3]],
  ["Six pack", [3, 3]],
  ["Gallery", [3, 3, 3]],
  ["Honeycomb", [3, 4, 3], 2],
  ["Hive", [2, 3, 2], 2],
  ["Diamonds", [2, 3, 2], 3],
  ["Kite", [1, 2, 1], 3],
  ["Mosaic", [4, 4, 4], 1],
  ["Cascade", [3, 2, 1]],
  ["Orbit", [3, 2, 3]],
];
const cuts = [
  "none",
  "none",
  "polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)",
  "polygon(50% 0,100% 50%,50% 100%,0 50%)",
];
export default function Configurator({
  id,
  studio = false,
}: {
  id: number;
  studio?: boolean;
}) {
  const { designs, rates, artGroups, collections } = useCatalog();
  const [plan, setPlan] = useState(studio ? 2 : 0),
    [shape, setShape] = useState(0),
    [spot, setSpot] = useState(0);
  const [art, setArt] = useState([id, 1, 2, 4, 3, 9, 10, 5, 7, 6, 11, 8]);
  const [room, setRoom] = useState(studio ? 1 : 0),
    [mat, setMat] = useState(0),
    [sz, setSz] = useState(1),
    [frame, setFrame] = useState(0);
  const [wall, setWall] = useState(""),
    [photos, setPhotos] = useState<Record<number, string>>({}),
    [scale, setScale] = useState(100),
    [pos, setPos] = useState([50, 33]);
  const [showAR, setAR] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const data = designs[id],
    width = sizes[sz],
    rows = plans[plan][1],
    count = rows.reduce((a, b) => a + b),
    bill = cost(mat, sz, frame, rates, shape);
  useEffect(() => {
    if (studio) {
      const first = Number(
        new URLSearchParams(location.search).get("art") ?? id,
      );
      if (designs[first]) setArt((a) => [first, ...a.slice(1)]);
    }
  }, [studio, id]);
  const urls = useRef<string[]>([]);
  useEffect(
    () => () => {
      urls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );
  function upload(file?: File, personal = false) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    if (personal) setPhotos({ ...photos, [spot]: url });
    else {
      setWall(url);
      setRoom(5);
      setPos([50, 50]);
    }
  }
  function add() {
    const titles = art
      .slice(0, count)
      .map((i, k) =>
        photos[k] ? "Personal photo " + (k + 1) : designs[i].name,
      );
    addItem(
      {
        description: [
          titles.join(", "),
          plans[plan][0],
          shapes[shape],
          materials[mat],
          width + " in wide",
          frames[frame],
        ].join(" · "),
        amount: bill.total * count,
        image: photos[0] ? undefined : asset(art[0]),
        selection: {
          shape,
          material: mat,
          size: sz,
          frames: Array(count).fill(frame),
        },
      },
      art.slice(0, count).map((_, i) => photos[i] || ""),
    );
  }
  function options(
    title: string,
    choices: string[],
    value: number,
    choose: (i: number) => void,
  ) {
    return (
      <fieldset>
        <legend>{title}</legend>
        <div className="variants">
          {choices.map((x, i) => (
            <button
              key={x}
              aria-pressed={i === value}
              onClick={() => choose(i)}
            >
              {title === "Frame" && i > 0 && (
                <i style={{ background: edges[i] }} />
              )}
              {x}
            </button>
          ))}
        </div>
      </fieldset>
    );
  }
  const max = Math.max(...rows),
    ratio = [0.75, 1, 0.866, 1][shape],
    dy = rows.every((n, i) => !i || Math.abs(n - rows[i - 1]) === 1)
      ? [1.09, 1.09, 0.82, 0.58][shape]
      : 1.09;
  const cols = (max * 1.09 - 0.09) * ratio,
    lines = 1 + (rows.length - 1) * dy;
  const normal =
    Math.min((room === 4 ? 80 : 51) / lines, 82 / cols) *
    Math.min(1.24, width / 12);
  const maximum = Math.floor((Math.min(96 / cols, 96 / lines) * 100) / normal);
  const unit = (normal * Math.min(scale, maximum)) / 100;
  const start = room === 4 ? 50 : pos[1];
  const clamp = (v: number, a: number) => Math.max(a, Math.min(100 - a, v));
  return (
    <section className="wall">
      <Suspense fallback={null}>
        <MaterialQuery choose={setMat} />
      </Suspense>
      <div className="crumb">
        <Link href="/wallpaper">← All prints</Link>
      </div>
      <div className="wc">
        <div className="scene-panel">
          <div
            className="stage"
            ref={stage}
            style={{ touchAction: room === 5 ? "none" : "pan-y" }}
            onPointerDown={(e) => {
              if (room === 5 && !(e.target as Element).closest("button"))
                e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const rect = e.currentTarget.getBoundingClientRect();
              setPos([
                ((e.clientX - rect.left) * 100) / rect.width,
                ((e.clientY - rect.top) * 100) / rect.height,
              ]);
            }}
          >
            {room !== 4 && (
              <img
                className="wall-bg"
                style={{ objectFit: room === 5 ? "contain" : "cover" }}
                alt={rooms[room] || "Your wall"}
                src={room === 5 ? wall : asset(pictures[room])}
                fetchPriority="high"
                draggable={false}
              />
            )}
            <div
              className="arrangement"
              style={{
                width: cols * unit + "%",
                height: lines * unit + "%",
                left: clamp(pos[0], (cols * unit) / 2) + "%",
                top: clamp(start, (lines * unit) / 2) + "%",
              }}
            >
              {rows.flatMap((n, j) =>
                Array.from({ length: n }, (_, k) => {
                  const p = rows.slice(0, j).reduce((a, b) => a + b, 0) + k;
                  return (
                    <button
                      key={p}
                      aria-label={"Print " + (p + 1)}
                      onClick={() => setSpot(p)}
                      style={{
                        left:
                          ((((max - n) / 2 + k) * 1.09 * ratio) / cols) * 100 +
                          "%",
                        top: ((j * dy) / lines) * 100 + "%",
                        width: (100 * ratio) / cols + "%",
                        height: 100 / lines + "%",
                        clipPath: cuts[shape],
                        background: edges[frame],
                      }}
                    >
                      <img
                        alt={
                          photos[p] ? "Personal photo" : designs[art[p]].name
                        }
                        draggable={false}
                        src={photos[p] || asset(art[p])}
                        style={{
                          clipPath: cuts[shape],
                          transform: frame ? "scale(.92)" : "none",
                        }}
                      />
                      {studio && p === spot && <b>✓</b>}
                    </button>
                  );
                }),
              )}
            </div>
            {room !== 5 && (
              <>
                <button
                  aria-label="Previous room"
                  className="prev"
                  onClick={() => {
                    setRoom((room + 4) % 5);
                    setPos([50, 33]);
                    setScale(100);
                  }}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Next room"
                  className="next"
                  onClick={() => {
                    setRoom((room + 1) % 5);
                    setPos([50, 33]);
                    setScale(100);
                  }}
                >
                  <ChevronRight />
                </button>
              </>
            )}
            {!studio && (
              <button
                className="place"
                data-shop-click="wall-preview"
                onClick={() => setAR(true)}
              >
                <Scan size={18} />
                See it on your wall
              </button>
            )}
          </div>
          <div className="thumbnails">
            {rooms.map((r, i) => (
              <button
                key={r}
                aria-pressed={room === i}
                onClick={() => {
                  setRoom(i);
                  setScale(100);
                  setPos([50, 33]);
                }}
              >
                <img
                  src={asset(i === 4 ? id : "thumb" + (i === 0 ? 3 : i - 1))}
                  alt=""
                />
                {r}
              </button>
            ))}
          </div>
          <label className="upload">
            <Upload size={16} />
            Upload my wall
            <input
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </label>
          {room === 5 && (
            <label className="block text-sm">
              Drag to position · Scale{" "}
              <input
                type="range"
                min={35}
                max={maximum}
                value={Math.min(scale, maximum)}
                onChange={(e) => setScale(+e.target.value)}
              />
            </label>
          )}
          <p>Room previews are illustrative. Your photos stay in this tab.</p>
        </div>
        <div className="spec">
          <span className="eyebrow">
            {studio ? "Princorr / Studio" : data.category + " / Wall art"}
          </span>
          <h1>{studio ? "Build a wall" : data.name}</h1>
          <div className="bill">
            {money(bill.total * count)}{" "}
            <span>
              {count} × {money(bill.print)}{" "}
              {frame > 0 && " + " + money(bill.extra * count) + " framing"}
            </span>
          </div>
          {studio && (
            <>
              {options("Shape", shapes, shape, setShape)}
              <label className="selectPlan">
                Layout
                <select
                  value={plan}
                  onChange={(e) => {
                    const i = +e.target.value;
                    setPlan(i);
                    setSpot(0);
                    setShape(plans[i][2] ?? shape);
                    setScale(100);
                  }}
                >
                  {plans.map(([n, a], i) => (
                    <option key={n} value={i}>
                      {n} · {a.reduce((x, y) => x + y)} prints
                    </option>
                  ))}
                </select>
              </label>
              <strong>
                Choose artwork for print {spot + 1} of {count}
              </strong>
              <div className="art-strip">
                {designs.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      setArt(art.map((x, i) => (i === spot ? d.id : x)));
                      setPhotos({ ...photos, [spot]: "" });
                      setSpot((spot + 1) % count);
                    }}
                  >
                    <img
                      alt={d.name}
                      src={asset("small" + d.id)}
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
              <label className="upload">
                <Upload size={16} />
                Add my own print
                <input
                  hidden
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => upload(e.target.files?.[0], true)}
                />
              </label>
            </>
          )}
          {options("Material", materials, mat, setMat)}
          <p>
            {finishes[mat]} · {money(rates[mat])}/sq ft
          </p>
          {options(
            "Print size",
            sizes.map((n) =>
              shape ? n + " in wide" : n + " × " + (n * 4) / 3 + " in",
            ),
            sz,
            setSz,
          )}
          {options("Frame", frames, frame, setFrame)}
          <button className="pc-btn w-full mt-6" onClick={add}>
            <ShoppingBag size={18} />
            Add to bag{" "}
            <span className="ml-auto">{money(bill.total * count)}</span>
          </button>
          <p>Sample price for testing. Delivery is excluded.</p>
          {!studio && (
            <Link className="studio-link" href={"/wallpaper/studio?art=" + id}>
              Try this in a gallery wall <ArrowRight size={16} />
            </Link>
          )}
          <ProductGuide
            description={data.description || artCopy(data.name)}
            active={materials[mat]}
            options={wallOptions}
          />
        </div>
      </div>
      {showAR && (
        <Viewer
          id={art[0]}
          shape={shape}
          source={photos[0]}
          size={sz}
          frame={frame}
          material={mat}
          close={() => setAR(false)}
        />
      )}
    </section>
  );
}
