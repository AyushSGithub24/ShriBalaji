"use client";
import { deviceId, designsCache } from "./device-files";
import { useEffect, useState } from "react";
import { reportShopEvent } from "./shop-analytics";
import { ShoppingBag } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import type { Selection } from "@/lib/print-rates";
export type Item = {
  files?: { key: string; name: string }[];
  image?: string;
  copies?: number;
  description: string;
  amount: number | null;
  proof?: string;
  selection?:
    | { item: string; qty: number }
    | Selection
    | { award: string; qty: number }
    | { shape?: number; material: number; size: number; frames: number[] };
};
export async function addItem(item: Item, sources: (File | string)[] = []) {
  if (sources.length) {
    try {
      const cache = await designsCache();
      item.files = [];
      for (const [i, src] of sources.entries()) {
        if (!src) continue;
        const blob =
          typeof src === "string" ? await (await fetch(src)).blob() : src;
        if (!blob.size || blob.size > 12582912) throw Error();
        const key = "/private-design/" + deviceId();
        await cache.put(key, new Response(blob));
        item.files.push({
          key,
          name: typeof src === "string" ? "personal-" + (i + 1) : src.name,
        });
      }
    } catch {
      alert(
        "Could not save the design. Use files up to 12 MB and allow browser storage.",
      );
      return;
    }
  }
  window.dispatchEvent(new CustomEvent("princorr-bag", { detail: item }));
}
export function getBag(): Item[] {
  try {
    return JSON.parse(localStorage.getItem("princorr-orders") || "[]");
  } catch {
    return [];
  }
}
export function putBag(items: Item[]) {
  try {
    const old = getBag();
    localStorage.setItem("princorr-orders", JSON.stringify(items));
    sessionStorage.removeItem("checkout-attempt");
    const kept = new Set(
      items.flatMap((i) => i.files?.map((f) => f.key) || []),
    );
    for (const f of old.flatMap((i) => i.files || []))
      if (!kept.has(f.key)) void designsCache().then((c) => c.delete(f.key));
    window.dispatchEvent(new Event("bag-update"));
    return true;
  } catch {
    alert(
      "Device storage full. Download existing proofs and remove a product before adding more.",
    );
    return false;
  }
}
export function ShopBag() {
  const [n, set] = useState(0),
    router = useRouter(),
    path = usePathname();
  useEffect(() => {
    function refresh() {
      set(getBag().reduce((a, i) => a + (i.copies || 1), 0));
    }
    function open(e: Event) {
      const item = (e as CustomEvent<Item>).detail;
      if (item && !putBag([...getBag(), item])) return;
      if (item) reportShopEvent("bag", "add-to-bag");
      router.push("/cart");
    }
    refresh();
    window.addEventListener("princorr-bag", open);
    window.addEventListener("bag-update", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("princorr-bag", open);
      window.removeEventListener("bag-update", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [router, path]);
  return (
    <button
      aria-label={"Bag, " + n + " items"}
      className="bag-icon"
      onClick={() => router.push("/cart")}
    >
      <ShoppingBag size={20} />
      {!!n && <b>{n}</b>}
    </button>
  );
}
