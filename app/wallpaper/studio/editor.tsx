"use client";
import { useCatalog } from "@/components/live-catalog";
import ProductGuide, { wallOptions, artCopy } from "@/components/product-guide";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Redo2,
  Undo2,
  Maximize,
  Shuffle,
  Plus,
  X,
} from "lucide-react";
import {
  asset,
  cost,
  edges,
  frames,
  materials,
  money,
  sizes,
} from "../catalog";
import { addItem } from "@/components/shop-bag";
import { setMaterial, setSize, type WallSet } from "../sets";
import "./editor.css";
const steps = ["Room", "Layout", "Art", "Finish", "Review"];
const rooms = ["Living room", "Bedroom", "Console", "Home corner"];
const shapes = ["Portrait", "Square", "Hexagon", "Diamond"];
const cuts = [
  "none",
  "none",
  "polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)",
  "polygon(50% 0,100% 50%,50% 100%,0 50%)",
];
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
function pattern(index: number, shape: number) {
  const rows = plans[index][1],
    ratio = [0.75, 1, 0.866, 1][shape];
  const dy = rows.every((n, i) => !i || Math.abs(n - rows[i - 1]) === 1)
    ? [1.08, 1.08, 0.81, 0.58][shape]
    : 1.08;
  const width = (Math.max(...rows) * 1.08 - 0.08) * ratio,
    height = 1 + (rows.length - 1) * dy;
  const parts = rows.flatMap((n, j) =>
    Array.from({ length: n }, (_, i) => ({
      width: (100 * ratio) / width + "%",
      height: 100 / height + "%",
      clipPath: cuts[shape],
      left:
        (100 * ((width - ratio) / 2 + (i - (n - 1) / 2) * 1.08 * ratio)) /
          width +
        "%",
      top: (100 * j * dy) / height + "%",
    })),
  );
  return { width, height, parts };
}
function Diagram({ id, shape }: { id: number; shape: number }) {
  const { width, height, parts } = pattern(id, shape);
  const unit = Math.min(55 / width, 34 / height);
  return (
    <span className="diagram">
      <span style={{ width: width * unit, height: height * unit }}>
        {parts.map((style, i) => (
          <i key={i} style={style} />
        ))}
      </span>
    </span>
  );
}
const start = {
  room: 2,
  wall: "",
  ratio: 1.5,
  plan: 11,
  shape: 3,
  art: [13, 1, 2, 4, 6, 9, 10, 3, 5, 7, 8, 11] as (number | string)[],
  frame: Array<number>(12).fill(0),
  mat: 0,
  size: 1,
  x: 0.5,
  y: 0.33,
  zoom: 100,
};
type Studio = typeof start;
const source = (n: string | number) => (typeof n === "number" ? asset(n) : n);
const clamp = (x: number, d: number) => Math.max(d / 2, Math.min(1 - d / 2, x));
export default function Editor({ pack }: { pack?: WallSet }) {
  const { designs, rates, artGroups, collections } = useCatalog();

  const [s, set] = useState<Studio>(() =>
      pack
        ? {
            ...start,
            room: Number(pack.room.slice(-1)),
            plan: 2,
            shape: 0,
            art: [...pack.ids, ...start.art.slice(pack.ids.length)],
            mat: setMaterial,
            size: setSize,
          }
        : start,
    ),
    [past, back] = useState<Studio[]>([]),
    [future, forward] = useState<Studio[]>([]);
  const [step, go] = useState(pack ? 4 : 1),
    [pick, select] = useState(0),
    [all, together] = useState(true);
  const modal = useRef<HTMLDialogElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    old: Studio;
    moved: boolean;
  } | null>(null);
  const uploads = useRef<string[]>([]);
  useEffect(() => {
    const raw = new URLSearchParams(location.search).get("art");
    if (!pack && raw !== null && designs[Number(raw)])
      set({
        ...start,
        art: [Number(raw), ...start.art.slice(1)],
        plan: 2,
        shape: 0,
      });
    return () => {
      uploads.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [step]);
  function save(old = s) {
    back((p) => [...p.slice(-39), old]);
    forward([]);
  }
  function change(v: Partial<Studio>) {
    save();
    set({ ...s, ...v });
  }
  function undo() {
    if (past.length) {
      forward([...future, s]);
      set(past[past.length - 1]);
      back(past.slice(0, -1));
    }
  }
  function redo() {
    if (future.length) {
      back([...past, s]);
      set(future[future.length - 1]);
      forward(future.slice(0, -1));
    }
  }
  const { width, height, parts } = pattern(s.plan, s.shape),
    count = parts.length,
    spot = Math.min(pick, count - 1);
  const aspect = s.room === 4 ? s.ratio : s.room === 3 ? 1 : 1.5;
  const unit = Math.min(
    (0.96 * aspect) / width,
    0.96 / height,
    (((Math.min(0.54 / height, (0.74 * aspect) / width) * sizes[s.size]) / 12) *
      s.zoom) /
      100,
  );
  const fw = (unit * width) / aspect,
    fh = unit * height;
  const bg =
    s.room === 4 ? s.wall : asset(s.room === 3 ? "corner" : "space" + s.room);
  const labels = s.art
    .slice(0, count)
    .map((n, i) =>
      typeof n === "string" ? "Personal photo " + (i + 1) : designs[n].name,
    );
  const bills = labels.map((_, i) =>
    cost(s.mat, s.size, s.frame[i], rates, s.shape),
  );
  const total = bills.reduce((v, b) => v + b.total, 0);
  const dimensions = shapes[s.shape] + " · " + sizes[s.size] + " in wide";
  function putArt(n: number | string) {
    change({ art: s.art.map((a, i) => (i === spot ? n : a)) });
    select((spot + 1) % count);
  }
  function upload(personal: boolean) {
    return (
      <label className="upload-choice">
        <Plus size={16} />
        {personal ? "Add my photo" : "Upload my wall"}
        <input
          hidden
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = "";
            const url = URL.createObjectURL(file);
            uploads.current.push(url);
            const photo = new Image();
            photo.onerror = () =>
              alert("Choose a readable JPG, PNG or WebP file.");
            photo.onload = () =>
              personal
                ? putArt(url)
                : change({
                    room: 4,
                    wall: url,
                    ratio: photo.naturalWidth / photo.naturalHeight,
                    x: 0.5,
                    y: 0.44,
                  });
            photo.src = url;
          }}
        />
      </label>
    );
  }
  function scene(large = false) {
    return (
      <div
        className="room-stage"
        style={{
          aspectRatio: aspect,
          width: "min(100%, " + aspect * (large ? 90 : 57) + "vh)",
          backgroundImage: 'url("' + bg + '")',
        }}
      >
        <div
          className="floorplan"
          style={{
            left: clamp(s.x, fw) * 100 + "%",
            top: clamp(s.y, fh) * 100 + "%",
            width: fw * 100 + "%",
            height: fh * 100 + "%",
          }}
          onPointerDown={(e) => {
            if (large || !e.isPrimary) return;
            drag.current = { x: e.clientX, y: e.clientY, old: s, moved: false };
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !e.isPrimary || !Number.isFinite(d.x)) return;
            const dx = e.clientX - d.x,
              dy = e.clientY - d.y;
            if (!d.moved && Math.hypot(dx, dy) < 5) return;
            if (!d.moved) {
              save(d.old);
              d.moved = true;
            }
            const r = e.currentTarget.parentElement!.getBoundingClientRect();
            set({
              ...d.old,
              x: clamp(clamp(d.old.x, fw) + dx / r.width, fw),
              y: clamp(clamp(d.old.y, fh) + dy / r.height, fh),
            });
          }}
          onPointerUp={() => {
            if (drag.current) drag.current.x = Infinity;
          }}
          onPointerCancel={() => (drag.current = null)}
        >
          {parts.map((style, i) => (
            <button
              key={i}
              disabled={large}
              aria-label={"Edit print " + (i + 1)}
              style={{ ...style, background: edges[s.frame[i]] }}
              onClick={(e) => {
                if (!e.detail || !drag.current?.moved) {
                  select(i);
                  if (step !== 3) go(2);
                }
                drag.current = null;
              }}
            >
              <img
                draggable={false}
                alt={labels[i]}
                src={source(s.art[i])}
                style={{
                  clipPath: cuts[s.shape],
                  transform: s.frame[i] ? "scale(.91)" : "none",
                }}
              />
              {!large && i === spot && (step === 2 || (step === 3 && !all)) && (
                <b>✓</b>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }
  function options(
    items: string[],
    value: number,
    choose: (i: number) => void,
  ) {
    return (
      <div className="st-options">
        {items.map((x, i) => (
          <button key={x} aria-pressed={value === i} onClick={() => choose(i)}>
            {x}
          </button>
        ))}
      </div>
    );
  }
  return (
    <section className="studio-shell">
      <div className="studio-top">
        <h1>
          Wall studio<span>.</span>
        </h1>
        <button onClick={undo} disabled={!past.length}>
          <Undo2 />
          Undo
        </button>
        <button onClick={redo} disabled={!future.length}>
          <Redo2 />
          Redo
        </button>
      </div>
      <div className="studio-desk">
        <div className="workspace">
          <div className="stage-wrap">
            {scene()}
            <button onClick={() => modal.current?.showModal()}>
              <Maximize />
              Preview
            </button>
          </div>
          <div className="studio-tools">
            <label>
              Scale
              <input
                aria-label="Scale"
                type="range"
                min={40}
                max={155}
                value={s.zoom}
                onPointerDown={() => save()}
                onKeyDown={(e) => {
                  if (e.key.startsWith("Arrow")) save();
                }}
                onChange={(e) => set({ ...s, zoom: +e.target.value })}
              />
            </label>
            <button onClick={() => change({ x: 0.5, y: 0.33, zoom: 100 })}>
              Recenter
            </button>
            <button
              onClick={() => {
                const a = designs.map((d) => d.id);
                change({
                  art: s.art.map(
                    () => a.splice(Math.floor(Math.random() * a.length), 1)[0],
                  ),
                });
              }}
            >
              <Shuffle />
              Shuffle
            </button>
          </div>
          <p>
            Drag the prints to position them. Tap a print to edit. Scale is
            illustrative.
          </p>
        </div>
        <div className="studio-side">
          <div className="studio-tabs">
            {steps.map((x, i) => (
              <button key={x} onClick={() => go(i)} aria-pressed={step === i}>
                {x}
              </button>
            ))}
          </div>
          <div ref={panel} className="studio-body">
            {step === 0 && (
              <>
                <h2>Choose a room</h2>
                {upload(false)}
                <p>Use a straight-on photo. Your photos stay in this tab.</p>
                <div className="st-options">
                  {[...rooms, ...(s.wall ? ["My wall"] : [])].map((x, i) => (
                    <button
                      key={x}
                      aria-pressed={s.room === i}
                      onClick={() => change({ room: i, x: 0.5, y: 0.33 })}
                    >
                      <img src={i === 4 ? s.wall : asset("thumb" + i)} alt="" />
                      {x}
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <h2>Print shape</h2>
                <div className="st-options">
                  {shapes.map((x, i) => (
                    <button
                      key={x}
                      aria-pressed={i === s.shape}
                      onClick={() => change({ shape: i })}
                    >
                      <i style={{ clipPath: cuts[i], width: i ? 17 : 12 }} />
                      {x}
                    </button>
                  ))}
                </div>
                <h2>16 layouts</h2>
                <div className="st-plans">
                  {plans.map(([x, , fixed], i) => (
                    <button
                      key={x}
                      aria-pressed={i === s.plan}
                      onClick={() => {
                        select(0);
                        change({ plan: i, shape: fixed ?? s.shape });
                      }}
                    >
                      <Diagram id={i} shape={fixed ?? s.shape} />
                      {x}
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <h2>
                  Print {spot + 1} of {count}
                </h2>
                {upload(true)}
                <p>
                  Pick a design for the highlighted space. Photos are cropped to
                  the print shape.
                </p>
                <div className="st-art">
                  {designs.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => putArt(d.id)}
                      aria-pressed={s.art[spot] === d.id}
                    >
                      <img src={asset("small" + d.id)} alt={d.name} />
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 3 && (
              <>
                <h2>Frames</h2>
                <label>
                  <input
                    type="checkbox"
                    checked={all}
                    onChange={(e) => together(e.target.checked)}
                  />{" "}
                  Apply next choice to all prints
                </label>
                <p>
                  {all
                    ? "Price per print"
                    : "Editing print " +
                      (spot + 1) +
                      ". Tap another print to switch."}
                </p>
                <div className="st-options">
                  {frames.map((x, i) => (
                    <button
                      key={x}
                      aria-pressed={s.frame[spot] === i}
                      onClick={() =>
                        change({
                          frame: s.frame.map((f, j) =>
                            all || j === spot ? i : f,
                          ),
                        })
                      }
                    >
                      <i
                        style={{
                          background: edges[i],
                          border: "1px solid #aaa",
                          borderRadius: 20,
                        }}
                      />
                      {x} {i ? "+" + money(cost(s.mat, s.size, i).extra) : ""}
                    </button>
                  ))}
                </div>
                <h2>Size</h2>
                {options(
                  sizes.map((n) =>
                    s.shape ? n + " in wide" : n + " × " + (n * 4) / 3 + " in",
                  ),
                  s.size,
                  (size) => change({ size }),
                )}
                <h2>Material</h2>
                {options(materials, s.mat, (mat) => change({ mat }))}
              </>
            )}
            {step === 4 && (
              <>
                <h2>
                  {plans[s.plan][0]} · {count} prints
                </h2>
                <p>
                  {dimensions} · {materials[s.mat]}
                </p>
                {labels.map((x, i) => (
                  <button
                    className="review-line"
                    key={i}
                    onClick={() => {
                      select(i);
                      together(false);
                      go(3);
                    }}
                  >
                    <img src={source(s.art[i])} alt="" />
                    <span>
                      {x}
                      <br />
                      {frames[s.frame[i]]}
                    </span>
                    {money(bills[i].total)}
                  </button>
                ))}
                <p>
                  Estimated total includes selected frames. Personal files must
                  be attached separately.
                </p>
              </>
            )}
          </div>
          <div className="studio-next">
            <div>
              {count} print{count === 1 ? "" : "s"}
              <strong>{money(total)}</strong>
            </div>
            <button
              onClick={() =>
                step < 4
                  ? go(step + 1)
                  : addItem(
                      {
                        description: [
                          plans[s.plan][0],
                          dimensions,
                          materials[s.mat],
                          ...labels.map(
                            (l, i) => l + " (" + frames[s.frame[i]] + ")",
                          ),
                        ].join(" · "),
                        amount: total,
                        image:
                          typeof s.art[0] === "number"
                            ? asset(s.art[0])
                            : undefined,
                        selection: {
                          shape: s.shape,
                          material: s.mat,
                          size: s.size,
                          frames: s.frame.slice(0, count),
                        },
                      },
                      s.art
                        .slice(0, count)
                        .map((v) => (typeof v === "string" ? v : "")),
                    )
              }
            >
              {step === 4 ? "Add to bag" : "Next · " + steps[step + 1]}
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
      <ProductGuide
        description="Combine prints in one arrangement. Select a layout, choose a design for each space and set your material and size. Add a frame to one print or the whole set."
        options={wallOptions}
        active={materials[s.mat]}
      />
      <dialog className="wall-preview" ref={modal}>
        {scene(true)}
        <button onClick={() => modal.current?.close()}>
          <X />
          Close
        </button>
      </dialog>
    </section>
  );
}
