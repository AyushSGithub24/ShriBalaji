import type { PDFDocumentProxy } from "pdfjs-dist";

export type FinishedPrint = {
  file: File;
  source: HTMLImageElement | HTMLCanvasElement;
  pdf?: PDFDocumentProxy;
  page: number;
};

export async function renderPdfPage(pdf: PDFDocumentProxy, pageNumber: number) {
  const page = await pdf.getPage(pageNumber);
  const natural = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({
    scale: 1800 / Math.max(natural.width, natural.height),
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(viewport.width));
  canvas.height = Math.max(1, Math.ceil(viewport.height));
  try {
    await page.render({ canvas, viewport, background: "#fff" }).promise;
    return canvas;
  } finally {
    page.cleanup();
  }
}

export async function readFinishedPrint(file: File): Promise<FinishedPrint> {
  if (!file.size || file.size > 12 * 1024 * 1024)
    throw Error("Choose a design up to 12 MB.");
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
    GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    const task = getDocument({
      data: await file.arrayBuffer(),
      enableXfa: false,
      useSystemFonts: true,
    });
    try {
      const pdf = await task.promise;
      return { file, pdf, page: 1, source: await renderPdfPage(pdf, 1) };
    } catch {
      await task.destroy().catch(() => {});
      throw Error("Couldn’t open this PDF. Try an unlocked, readable PDF.");
    }
  }
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) &&
    (file.type || !/\.(png|jpe?g|webp)$/i.test(file.name))
  ) {
    throw Error("Choose a PDF, PNG, JPG or WebP file.");
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    if (image.naturalWidth * image.naturalHeight > 80000000)
      throw Error("This image is too large to preview. Export a smaller copy.");
    return { file, source: image, page: 1 };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function finishedDimensions(source: FinishedPrint["source"]) {
  return source instanceof HTMLImageElement
    ? { width: source.naturalWidth, height: source.naturalHeight }
    : { width: source.width, height: source.height };
}

export function drawFinishedPrint(
  canvas: HTMLCanvasElement,
  source: FinishedPrint["source"],
  ratio: number,
) {
  canvas.width = Math.max(1, Math.round(1800 * Math.min(1, ratio)));
  canvas.height = Math.max(1, Math.round(1800 / Math.max(1, ratio)));
  const context = canvas.getContext("2d");
  if (!context) throw Error("Preview canvas is unavailable.");
  const { width, height } = finishedDimensions(source);
  const scale = Math.min(canvas.width / width, canvas.height / height);
  const fitWidth = width * scale;
  const fitHeight = height * scale;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    source,
    (canvas.width - fitWidth) / 2,
    (canvas.height - fitHeight) / 2,
    fitWidth,
    fitHeight,
  );
}
