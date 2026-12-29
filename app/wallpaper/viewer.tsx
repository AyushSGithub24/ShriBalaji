"use client";
import { useEffect, useRef, useState } from "react";
import { asset, edges } from "./catalog";
const scripts = new Map<string, Promise<void>>();
function load(name: string) {
  if (!scripts.has(name))
    scripts.set(
      name,
      new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "/princorr/" + name;
        s.onload = () => resolve();
        s.onerror = reject;
        document.head.append(s);
      }),
    );
  return scripts.get(name)!;
}
declare global {
  interface Window {
    buildPrintModel: (image: string, s: number, f: number, m: number) => string;
  }
}
type Props = {
  id: number;
  source?: string;
  shape: number;
  size: number;
  frame: number;
  material: number;
  close: () => void;
};
export default function Viewer({
  id,
  size,
  frame,
  material,
  close,
  shape,
  source,
}: Props) {
  const modal = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("Loading 3D preview…");
  const [photo, showPhoto] = useState(""),
    [ready, setReady] = useState(false),
    [attempt, retry] = useState(0);
  const [camera, setCamera] = useState(
      () =>
        window.matchMedia("(pointer: coarse)").matches ||
        window.innerWidth < 820 ||
        !!shape,
    ),
    [position, setPosition] = useState([50, 45]),
    [scale, setScale] = useState(33);
  useEffect(() => {
    modal.current?.showModal();
  }, []);
  useEffect(() => {
    setReady(false);
    let active = true,
      url = "",
      stream: MediaStream | undefined;
    const container = stage.current!;
    async function run() {
      if (camera) {
        if (photo) {
          setReady(true);
          setMessage("Drag and resize the print on your photo.");
          return;
        }
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          setMessage(
            "Live camera needs HTTPS or localhost. On this connection, take a wall photo instead.",
          );
          return;
        }
        setMessage(
          "Drag to move the print. Manual camera preview is approximate.",
        );
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = document.createElement("video");
        video.muted = true;
        video.playsInline = true;
        video.autoplay = true;
        video.srcObject = stream;
        container.append(video);
        await video.play();
        if (active) setReady(true);
        return;
      }
      setMessage("Preparing your print…");
      const image = new Image();
      image.src = source || asset(id);
      await Promise.all([
        load("viewer.js"),
        load("wall-model.js"),
        image.decode(),
      ]);
      if (!active) return;
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext("2d")!.drawImage(image, 0, 0);
      url = window.buildPrintModel(
        canvas.toDataURL("image/jpeg", 0.92),
        size,
        frame,
        material,
      );
      const mv = document.createElement("model-viewer") as HTMLElement & {
        canActivateAR: boolean;
      };
      for (const [k, v] of Object.entries({
        src: url,
        ar: "",
        "ar-placement": "wall",
        "ar-scale": "fixed",
        "ar-modes": "webxr quick-look",
        "camera-controls": "",
        alt: "3D print preview",
      }))
        mv.setAttribute(k, v);
      const button = document.createElement("button");
      button.slot = "ar-button";
      button.className = "pc-btn";
      button.textContent = "Place on your wall";
      mv.append(button);
      mv.addEventListener("load", () => {
        if (active)
          setMessage(
            mv.canActivateAR
              ? "Scan a vertical wall to place your print."
              : "Drag to rotate. AR placement requires a supported phone on HTTPS. You can also upload a wall photo on the product page.",
          );
      });
      mv.addEventListener("error", () => {
        if (active)
          setMessage("3D unavailable. Try the camera or upload your wall.");
      });
      container.append(mv);
    }
    run().catch((error) => {
      stream?.getTracks().forEach((t) => t.stop());
      if (active && camera) {
        setMessage(
          error?.name === "NotAllowedError"
            ? "Allow camera access in browser settings, then try again."
            : "Camera unavailable. Close other camera apps or take a wall photo.",
        );
        return;
      }
      if (active)
        setMessage(
          "Preview unavailable. Check permissions or upload a wall photo on the product page.",
        );
    });
    return () => {
      active = false;
      container.replaceChildren();
      if (url) URL.revokeObjectURL(url);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [id, size, frame, material, camera, photo, attempt, source]);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  return (
    <dialog className="pc-modal" ref={modal} onClose={close}>
      <div className="crumb">
        <h2>Wall preview</h2>
        <button onClick={() => modal.current?.close()}>Close ×</button>
      </div>
      <div className="variants mb-4">
        {!shape && (
          <button aria-pressed={!camera} onClick={() => setCamera(false)}>
            3D & AR
          </button>
        )}
        <button aria-pressed={camera} onClick={() => setCamera(true)}>
          Live camera
        </button>
      </div>
      <div className="relative overflow-hidden">
        <div ref={stage} className="viewer" />
        {camera && photo && (
          <img
            className="absolute inset-0 w-full h-full object-contain"
            src={photo}
            alt="Wall photo"
          />
        )}
        {camera && !ready && (
          <div className="absolute inset-0 grid place-content-center text-center p-6">
            <p>{message}</p>
            {window.isSecureContext && (
              <button
                className="underline my-3"
                onClick={() => retry(attempt + 1)}
              >
                Retry camera
              </button>
            )}
          </div>
        )}
        {camera && ready && (
          <img
            alt="Print"
            className="absolute touch-none -translate-x-1/2 -translate-y-1/2"
            draggable={false}
            style={{
              left: position[0] + "%",
              top: position[1] + "%",
              width: scale + "%",
              aspectRatio: ["3 / 4", "1", "0.866", "1"][shape],
              objectFit: "cover",
              clipPath: [
                "none",
                "none",
                "polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)",
                "polygon(50% 0,100% 50%,50% 100%,0 50%)",
              ][shape],
              border: frame ? "6px solid " + edges[frame] : "none",
            }}
            src={source || asset(id)}
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const rect = stage.current!.getBoundingClientRect();
              setPosition([
                Math.max(
                  5,
                  Math.min(95, ((e.clientX - rect.left) * 100) / rect.width),
                ),
                Math.max(
                  5,
                  Math.min(95, ((e.clientY - rect.top) * 100) / rect.height),
                ),
              ]);
            }}
          />
        )}
      </div>
      {camera && ready && (
        <input
          className="w-full my-3"
          aria-label="Scale"
          type="range"
          min={12}
          max={65}
          value={scale}
          onChange={(e) => setScale(+e.target.value)}
        />
      )}
      {(!camera || ready) && <p role="status">{message}</p>}
      {camera && (
        <div className="flex flex-wrap gap-3 my-3">
          <label className="pc-btn cursor-pointer">
            Take wall photo
            <input
              className="sr-only"
              type="file"
              capture="environment"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) showPhoto(URL.createObjectURL(f));
              }}
            />
          </label>
          {photo && (
            <button onClick={() => showPhoto("")}>Back to camera</button>
          )}
          {ready && (
            <button
              onClick={() => {
                setPosition([50, 45]);
                setScale(33);
              }}
            >
              Reset
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
