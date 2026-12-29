"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, ChevronDown, X, Menu } from "lucide-react";
import type { Listing } from "@/lib/store";
export default function ProductMenu({
  list,
  groups,
}: {
  list: Listing[];
  groups: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const box = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const matches = list.filter((p) =>
    (p.name + " " + groups[p.section] + " " + p.line)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  function close() {
    box.current?.close();
  }
  useEffect(() => {
    if (!open) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, [open]);
  return (
    <>
      <button
        className="all-link"
        aria-label="Browse all products"
        aria-expanded={open}
        onClick={() => {
          setQuery("");
          box.current?.showModal();
          setOpen(true);
        }}
      >
        <Menu size={22} /> <span>All products</span>
        <ChevronDown size={15} />
      </button>
      <dialog
        ref={box}
        className="product-menu"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div>
          <div className="findbar">
            <Search size={22} />
            <input
              aria-label="Search products"
              value={query}
              placeholder="Search prints, awards, signage…"
              onChange={(e) => setQuery(e.target.value)}
            />
            <button aria-label="Close menu" onClick={close}>
              <X />
            </button>
          </div>
          <div className="shortcuts">
            <Link href="/" onClick={close}>
              Shop all
            </Link>
            <Link href="/wallpaper/studio" onClick={close}>
              Wall studio
            </Link>
            <Link href="/contact" onClick={close}>
              Contact
            </Link>
          </div>
          {!matches.length && <p>No matches. Try “cricket” or “award”.</p>}
          <div className="directory">
            {Object.entries(groups).map(([g, title]) => {
              const products = matches.filter((p) => p.section === g);
              return products.length ? (
                <section key={g}>
                  <Link
                    className="group-link"
                    onClick={close}
                    href={g === "prints" ? "/wallpaper" : "/category/" + g}
                  >
                    {title} ↗
                  </Link>
                  {products.map((p) => (
                    <Link
                      key={p.href}
                      prefetch={false}
                      href={p.href}
                      onClick={close}
                    >
                      {p.name}
                    </Link>
                  ))}
                </section>
              ) : null;
            })}
          </div>
        </div>
      </dialog>
    </>
  );
}
