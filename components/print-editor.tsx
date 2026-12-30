"use client";
import ProductGuide from "./product-guide";
import { BulkNote } from "./bulk-note";
import { useState, useEffect, useRef } from "react";
import { Download, Upload, ShoppingBag, Check, Maximize2 } from "lucide-react";
import { sections } from "@/lib/store";
import Link from "next/link";
import { addItem } from "./shop-bag";
import { money } from "@/app/wallpaper/catalog";
import { calculate, type RateCard, paperSizes } from "@/lib/print-rates";
import { palettes, textFields, samples, drawProof } from "./print-proof";
import {
  drawFinishedPrint,
  finishedDimensions,
  readFinishedPrint,
  renderPdfPage,
  type FinishedPrint,
} from "./finished-print";
import "./print-editor.css";
export default function PrintEditor({
  slug,
  card,
  packSize,
  tiers,
  name,
  category,
  description,
}: {
  slug: string;
  card: RateCard;
  packSize: number;
  tiers: import("@/lib/items").Tier[];
  name: string;
  category: string;
  description: string;
}) {
  const kind = card.kind,
    area = card.basis === "area";
  const allowsFullDesign = kind === "cards" || kind === "banner";
  const [stock, setStock] = useState(Object.keys(card.stock)[0]),
    [finish, setFinish] = useState(Object.keys(card.finish)[0]);
  const [paper, setPaper] = useState("A4"),
    [qty, setQty] = useState(1);
  const [unit, setUnit] = useState("ft"),
    [dim, setDim] = useState([card.width, card.height]);
  const [words, setWords] = useState([...samples[kind]]),
    [theme, setTheme] = useState(kind === "sign" ? 1 : 0);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null),
    [error, setError] = useState(""),
    [pending, busy] = useState(false);
  const [step, tab] = useState(0);
  const original = useRef<File | null>(null);
  const [artwork, attach] = useState<File>();
  const [useFinished, chooseFinished] = useState(false);
  const [finished, setFinished] = useState<FinishedPrint>();
  const [finishedError, setFinishedError] = useState("");
  const [rendering, setRendering] = useState(false);
  const pdf = finished?.pdf;
  const [painted, paint] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    preview = useRef<HTMLDialogElement>(null),
    large = useRef<HTMLImageElement>(null);
  const selection = {
    slug,
    qty,
    width: dim[0],
    height: dim[1],
    stock,
    finish,
    paper,
  };
  let bill: ReturnType<typeof calculate> | undefined;
  try {
    bill = calculate(selection, { [slug]: card });
  } catch {}
  const ratio = (bill?.width || card.width) / (bill?.height || card.height);
  const previewDimensions = finished
    ? finishedDimensions(finished.source)
    : undefined;
  const aspectMismatch =
    previewDimensions &&
    Math.abs(previewDimensions.width / previewDimensions.height / ratio - 1) >
      0.025;
  const sizeText = area
    ? dim.map((n) => +(n / (unit === "ft" ? 12 : 1)).toFixed(5)).join(" × ") +
      " " +
      unit
    : kind === "cards"
      ? card.width + " × " + card.height + " in"
      : paper;
  useEffect(() => {
    if (canvas.current) {
      try {
        if (useFinished) {
          if (!finished) {
            paint(false);
            return;
          }
          drawFinishedPrint(canvas.current, finished.source, ratio);
        } else drawProof(canvas.current, kind, words, theme, ratio, logo);
        paint(true);
      } catch {
        paint(false);
      }
    }
  }, [kind, words, theme, ratio, logo, useFinished, finished]);
  useEffect(
    () => () => {
      if (pdf) void pdf.loadingTask.destroy().catch(() => {});
    },
    [pdf],
  );
  const valid =
    !!bill &&
    painted &&
    (useFinished
      ? !!finished && !finishedError && !rendering
      : !!words[0].trim() &&
        (kind !== "certificate" || !!words[1].trim()) &&
        !pending &&
        !error);
  async function loadFinished(file?: File) {
    if (!file) return;
    setRendering(true);
    setFinishedError("");
    setFinished(undefined);
    try {
      setFinished(await readFinishedPrint(file));
    } catch (error) {
      setFinishedError(
        error instanceof Error ? error.message : "Couldn’t read the design.",
      );
    } finally {
      setRendering(false);
    }
  }
  async function selectPdfPage(page: number) {
    if (!finished?.pdf || page < 1 || page > finished.pdf.numPages) return;
    setRendering(true);
    setFinishedError("");
    try {
      setFinished({
        ...finished,
        page,
        source: await renderPdfPage(finished.pdf, page),
      });
    } catch {
      setFinishedError("Couldn’t render this PDF page.");
    } finally {
      setRendering(false);
    }
  }
  async function load(file?: File) {
    if (!file) return;
    setError("");
    busy(true);
    try {
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
      )
        throw Error();
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        original.current = file;
        setLogo(img);
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      setError("Choose a valid PNG, JPG or WebP up to 5 MB.");
    } finally {
      busy(false);
    }
  }
  function save() {
    if (!valid || !bill || !canvas.current) return;
    const description = [
      name,
      kind === "cards" ? qty * packSize + " cards" : qty + " × " + sizeText,
      stock,
      finish,
      ...(useFinished
        ? ["Print the uploaded finished design", finished?.file.name ?? ""]
        : [
            palettes[theme][0],
            ...words.filter((x) => x.trim()),
            logo ? "Custom logo" : "",
            artwork ? "Use attached finished design instead of proof" : "",
          ]),
    ]
      .filter(Boolean)
      .join(" · ");
    addItem(
      {
        description,
        amount: bill.amount,
        selection,
        proof: canvas.current.toDataURL("image/jpeg", 0.94),
      },
      (useFinished ? [finished?.file] : [original.current, artwork]).filter(
        (x): x is File => !!x,
      ),
    );
  }
  const choices = (
    title: string,
    items: string[],
    value: string,
    onPick: (x: string) => void,
  ) => (
    <fieldset>
      <legend>{title}</legend>
      <div className="print-choices">
        {items.map((x) => (
          <button key={x} aria-pressed={x === value} onClick={() => onPick(x)}>
            {x}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <section className="print-editor">
      <div className="print-trail">
        <Link href="/">Shop</Link> /{" "}
        <Link href={"/category/" + category}>{sections[category]}</Link> /{" "}
        {name}
      </div>
      <div className="print-layout">
        <div className="proof-wrap">
          <div className="proof-area">
            {useFinished && (!finished || rendering) && (
              <p className="px-5 text-center font-semibold">
                {rendering
                  ? "Preparing your design…"
                  : "Upload your design to preview it here"}
              </p>
            )}
            {!painted && !useFinished && (
              <div
                style={{
                  width: "83%",
                  aspectRatio: String(ratio),
                  display: "grid",
                  alignContent: "center",
                  textAlign: "center",
                  gap: 6,
                  background:
                    kind === "certificate"
                      ? palettes[theme][3]
                      : palettes[theme][1],
                  color:
                    kind === "certificate"
                      ? palettes[theme][1]
                      : palettes[theme][3],
                  padding: 14,
                  overflow: "hidden",
                }}
              >
                <b>{words[0]}</b>
                <span>{words[1]}</span>
              </div>
            )}
            <canvas
              style={{
                visibility:
                  painted && (!useFinished || (finished && !rendering))
                    ? "visible"
                    : "hidden",
              }}
              aria-label={name + " live preview"}
              ref={canvas}
            />
            <button
              aria-label="Enlarge proof"
              disabled={!painted || (useFinished && (!finished || rendering))}
              onClick={() => {
                large.current!.src = canvas.current!.toDataURL();
                preview.current?.showModal();
              }}
            >
              <Maximize2 size={18} />
            </button>
          </div>
          <div className="proof-meta">
            <span>
              {sizeText} · {stock}
            </span>
            <button
              disabled={!painted || (useFinished && (!finished || rendering))}
              onClick={() => {
                const a = document.createElement("a");
                a.href = canvas.current!.toDataURL();
                a.download = "Princorr-" + slug + ".png";
                a.click();
              }}
            >
              <Download size={16} /> Save proof
            </button>
          </div>
          {useFinished && finished?.pdf && finished.pdf.numPages > 1 && (
            <div className="proof-meta">
              <button
                disabled={rendering || finished.page <= 1}
                onClick={() => selectPdfPage(finished.page - 1)}
              >
                ← Previous page
              </button>
              <span aria-live="polite">
                Page {finished.page} of {finished.pdf.numPages}
              </span>
              <button
                disabled={rendering || finished.page >= finished.pdf.numPages}
                onClick={() => selectPdfPage(finished.page + 1)}
              >
                Next page →
              </button>
            </div>
          )}
          {useFinished && finished && aspectMismatch && (
            <p className="finished-print-note" role="status">
              Your design and print size have different proportions. The preview
              shows the full artwork with margins. Check the selected size
              before ordering.
            </p>
          )}
          {useFinished && finishedError && (
            <p className="finished-print-note" role="alert">
              {finishedError}
            </p>
          )}
        </div>
        <div className="print-controls">
          <h1>{name}</h1>
          <div className="print-total" aria-live="polite">
            <b>{bill ? money(bill.amount) : "—"}</b>
            <span>
              Sample price ·{" "}
              {kind === "cards"
                ? qty * packSize + " cards"
                : qty + " print" + (qty === 1 ? "" : "s")}
            </span>
          </div>
          {allowsFullDesign ? (
            <div
              className="print-choices design-mode"
              role="group"
              aria-label="Choose how to supply your design"
            >
              <button
                aria-pressed={!useFinished}
                disabled={rendering}
                onClick={() => {
                  chooseFinished(false);
                  tab(0);
                }}
              >
                Use a template
              </button>
              <button
                aria-pressed={useFinished}
                disabled={pending}
                onClick={() => {
                  chooseFinished(true);
                  tab(0);
                }}
              >
                Upload full design
              </button>
            </div>
          ) : (
            <label className="block my-4 text-sm">
              Attach finished design (optional){" "}
              <input
                className="block w-full mt-2"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => attach(e.target.files?.[0])}
              />
              <small>
                Print this file instead of the preview · up to 12 MB
              </small>
            </label>
          )}
          <BulkNote tiers={tiers} packs={kind === "cards"} />
          <div className="edit-nav">
            {[
              useFinished ? "1  Your design" : "1  Personalise",
              "2  Print options",
            ].map((x, i) => (
              <button key={x} aria-pressed={step === i} onClick={() => tab(i)}>
                {x}
              </button>
            ))}
          </div>
          {step === 0 ? (
            useFinished ? (
              <>
                <div className="finished-print-upload">
                  <label>
                    <Upload size={17} />
                    {finished
                      ? "Replace finished design"
                      : "Upload finished design"}
                    <input
                      type="file"
                      disabled={rendering}
                      className="sr-only"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={(e) => {
                        void loadFinished(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <p>PDF, PNG, JPG or WebP · up to 12 MB</p>
                  {finished && (
                    <div className="finished-print-file">
                      <span>{finished.file.name}</span>
                      <button
                        disabled={rendering}
                        onClick={() => {
                          setFinished(undefined);
                          setFinishedError("");
                        }}
                      >
                        Remove design
                      </button>
                    </div>
                  )}
                </div>
                <button
                  className="pc-btn"
                  disabled={
                    !finished || rendering || !!finishedError || !painted
                  }
                  onClick={() => tab(1)}
                >
                  Choose size &amp; printing →
                </button>
              </>
            ) : (
              <>
                <div className="logo-row">
                  <label>
                    <Upload size={17} />
                    {pending
                      ? "Loading…"
                      : logo
                        ? "Replace logo"
                        : "Upload logo"}
                    <input
                      type="file"
                      disabled={pending}
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        load(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {logo || error ? (
                    <button
                      onClick={() => {
                        original.current = null;
                        setLogo(null);
                        setError("");
                      }}
                    >
                      Remove
                    </button>
                  ) : (
                    <span>PNG, JPG, WebP · 5 MB</span>
                  )}
                </div>
                {error && <p role="alert">{error}</p>}
                <div className="print-fields">
                  {textFields[kind].map((x, i) => (
                    <label key={x}>
                      {x}
                      {i === 0 || (kind === "certificate" && i === 1)
                        ? " *"
                        : ""}
                      <input
                        value={words[i]}
                        maxLength={i === 0 ? 48 : 80}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          setWords(
                            words.map((y, j) => (i === j ? e.target.value : y)),
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
                <div className="print-colours">
                  <span>Colour · {palettes[theme][0]}</span>
                  {palettes.map(([x, c], i) => (
                    <button
                      key={x}
                      aria-label={x}
                      style={{ background: c }}
                      aria-pressed={theme === i}
                      onClick={() => setTheme(i)}
                    >
                      {i === theme && <Check size={17} />}
                    </button>
                  ))}
                </div>
                <button
                  className="pc-btn"
                  disabled={
                    !words[0].trim() ||
                    !!error ||
                    pending ||
                    (kind === "certificate" && !words[1].trim())
                  }
                  onClick={() => tab(1)}
                >
                  Choose size & printing →
                </button>
              </>
            )
          ) : (
            <>
              {area && (
                <>
                  <div className="print-unit">
                    <strong>Dimensions</strong>
                    {["ft", "in"].map((x) => (
                      <button
                        key={x}
                        aria-pressed={unit === x}
                        onClick={() => setUnit(x)}
                      >
                        {x === "in" ? "Inches" : "Feet"}
                      </button>
                    ))}
                  </div>
                  <div className="print-fields">
                    {["Width", "Height"].map((x, i) => (
                      <label key={x}>
                        {x} ({unit})
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={
                            dim[i]
                              ? Number(
                                  (dim[i] / (unit === "ft" ? 12 : 1)).toFixed(
                                    6,
                                  ),
                                )
                              : ""
                          }
                          onChange={(e) =>
                            setDim(
                              dim.map((y, j) =>
                                i === j
                                  ? Number(e.target.value) *
                                    (unit === "ft" ? 12 : 1)
                                  : y,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                </>
              )}
              {kind === "certificate" &&
                choices("Paper size", Object.keys(paperSizes), paper, setPaper)}
              {choices(
                area ? "Print material" : "Paper stock",
                Object.keys(card.stock),
                stock,
                setStock,
              )}
              {choices(
                slug === "solvent-print" ? "Resolution" : "Finish",
                Object.keys(card.finish),
                finish,
                setFinish,
              )}
              <label className="qty-row">
                {kind === "cards" ? "Packs of " + packSize : "Quantity"}
                <input
                  aria-label="Quantity"
                  type="number"
                  min="1"
                  max="999"
                  value={qty || ""}
                  onChange={(e) => setQty(+e.target.value)}
                />
              </label>
              {bill ? (
                <div className="print-calc">
                  {area && (
                    <div>
                      {+bill.area.toFixed(4)} sq ft × {money(bill.rate)}/sq ft{" "}
                      {bill.area * bill.rate < card.minimum &&
                        " · " + money(card.minimum) + " minimum per print"}
                    </div>
                  )}
                  <div>
                    {money(bill.unit)} per {kind === "cards" ? "pack" : "print"}{" "}
                    × {qty} <strong>{money(bill.amount)}</strong>
                  </div>
                </div>
              ) : (
                <p role="alert">
                  Use a whole quantity from 1 to 999
                  {area ? " and dimensions of 1–480 inches" : ""}.
                </p>
              )}
              <button className="pc-btn" disabled={!valid} onClick={save}>
                <ShoppingBag size={18} /> Add to bag{" "}
                {bill && " · " + money(bill.amount)}
              </button>
            </>
          )}
          <p>
            Sample rates for testing. Review all text before ordering.{" "}
            {area ? "Print only, excluding installation." : ""}
          </p>
          <ProductGuide
            description={description}
            active={stock}
            options={[...Object.keys(card.stock), ...Object.keys(card.finish)]}
            extra={
              area
                ? "Enter width and height in feet or inches. Pricing uses the area in square feet and the minimum charge per print. Installation is excluded."
                : ""
            }
          />
        </div>
      </div>
      <dialog className="print-zoom" ref={preview}>
        <button onClick={() => preview.current?.close()}>Close ×</button>
        <img alt="Design proof" ref={large} />
      </dialog>
    </section>
  );
}
