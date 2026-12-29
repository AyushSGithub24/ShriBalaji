"use client";
import { Palette } from "lucide-react";
import { useEffect, useState } from "react";
const palettes = ["clay", "forest", "indigo"];
export default function PaletteSwitch() {
  const [current, setCurrent] = useState("clay");
  function apply(name: string) {
    document.documentElement.dataset.palette = name;
    setCurrent(name);
  }
  useEffect(() => {
    try {
      const chosen = localStorage.getItem("princorr-palette");
      if (chosen && palettes.includes(chosen)) apply(chosen);
    } catch {}
  }, []);
  return (
    <label
      className="relative grid place-items-center p-2 rounded-full hover:bg-secondary"
      title="Colour theme"
    >
      <Palette size={19} className="text-accent" />
      <select
        aria-label="Colour theme"
        value={current}
        className="absolute inset-0 w-full opacity-0 cursor-pointer"
        onChange={(e) => {
          apply(e.target.value);
          try {
            localStorage.setItem("princorr-palette", e.target.value);
          } catch {}
        }}
      >
        {palettes.map((x) => (
          <option key={x} value={x}>
            {x[0].toUpperCase() + x.slice(1)}
          </option>
        ))}
      </select>
    </label>
  );
}
