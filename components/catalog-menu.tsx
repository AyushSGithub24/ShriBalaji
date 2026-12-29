"use client";
import { useCatalog } from "@/components/live-catalog";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Menu,
  Search,
  X,
} from "lucide-react";
import type { Listing } from "@/lib/store";
import { artLink } from "@/app/wallpaper/collections";
import { asset } from "@/app/wallpaper/catalog";
export default function CatalogMenu({
  list,
  groups,
}: {
  list: Listing[];
  groups: Record<string, string>;
}) {
  const { designs, rates, artGroups, collections } = useCatalog();
  const [open, setOpen] = useState<"products" | "art" | null>(null);
  const [group, setGroup] = useState(0),
    [row, setRow] = useState(0),
    [query, search] = useState(""),
    [page, setPage] = useState(0);
  const panel = useRef<HTMLDivElement>(null),
    allBtn = useRef<HTMLButtonElement>(null),
    artBtn = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const departments = Object.keys(groups);
  const art = group < artGroups.length;
  const selected = artGroups[group]?.groups[row];
  const dept = departments[row];
  const results = list.filter((p) =>
    (p.name + " " + groups[p.section] + " " + p.line)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const isSearch = !!query.trim();
  const featured =
    art && selected
      ? selected.ids.slice(0, 3).map((i) => ({
          name: designs[i].name,
          href: artLink(i, selected.material, designs),
          image: asset("small" + i),
        }))
      : list.filter((p) => p.section === dept).slice(0, 3);
  const url = art
    ? "/wallpaper?collection=" + selected?.slug
    : dept === "prints"
      ? "/wallpaper"
      : "/category/" + dept;
  function cancel() {
    if (timer.current) clearTimeout(timer.current);
  }
  function close() {
    cancel();
    setOpen(null);
  }
  function show(type: "art" | "products") {
    cancel();
    setGroup(type === "art" ? 0 : artGroups.length);
    setRow(0);
    setPage(0);
    search("");
    setOpen(type);
  }
  function change(i: number) {
    if (i !== group) {
      setGroup(i);
      setRow(0);
    }
  }
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      const t = e.target as Node;
      if (
        !panel.current?.contains(t) &&
        !allBtn.current?.contains(t) &&
        !artBtn.current?.contains(t)
      )
        close();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        (open === "art" ? artBtn : allBtn).current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("popstate", close);
    return () => {
      cancel();
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("popstate", close);
    };
  }, [open]);
  const triggers = (type: "products" | "art") => ({
    "aria-expanded": open === type,
    "aria-controls": "mega-shop",
    onClick: () => (open === type ? close() : show(type)),
    onMouseEnter: () => {
      cancel();
      if (
        window.matchMedia("(hover:hover) and (min-width:801px)").matches &&
        open !== type
      )
        timer.current = setTimeout(() => show(type), 180);
    },
    onMouseLeave: cancel,
  });
  return (
    <>
      <button
        {...triggers("products")}
        ref={allBtn}
        className="all-link"
        aria-label="Browse all products"
      >
        <Menu size={22} />
        <span>All products</span>
        <ChevronDown size={15} />
      </button>
      <button {...triggers("art")} ref={artBtn} className="wall-trigger">
        Wall art <ChevronDown size={15} />
      </button>
      {open && (
        <>
          <div className="mega-shade" onClick={close} />
          <div
            className="mega-shop"
            ref={panel}
            id="mega-shop"
            aria-label="Product navigation"
            onMouseEnter={cancel}
            onMouseLeave={() => {
              if (
                window.matchMedia("(hover:hover) and (min-width:801px)")
                  .matches &&
                !panel.current?.contains(document.activeElement)
              )
                timer.current = setTimeout(close, 450);
            }}
          >
            <div className="mega-head">
              <Search size={19} />
              <input
                type="search"
                aria-label="Search products"
                value={query}
                placeholder="Search art, awards, signage…"
                onChange={(e) => {
                  search(e.target.value);
                  setPage(0);
                }}
              />
              <button
                aria-label="Close menu"
                onClick={() => {
                  close();
                  (open === "art" ? artBtn : allBtn).current?.focus();
                }}
              >
                <X size={21} />
              </button>
            </div>
            {isSearch ? (
              <div className="mega-search">
                <p>{results.length} results</p>
                <div>
                  {results.slice(page * 6, page * 6 + 6).map((p) => (
                    <Link
                      href={p.href}
                      key={p.href}
                      prefetch={false}
                      onClick={close}
                    >
                      <img src={p.image} alt="" />
                      {p.name}
                    </Link>
                  ))}
                </div>
                {!results.length && (
                  <button onClick={() => search("")}>Clear search</button>
                )}
                {results.length > 6 && (
                  <div className="turn">
                    <button disabled={!page} onClick={() => setPage(page - 1)}>
                      ← Previous
                    </button>
                    <span>
                      {page + 1} / {Math.ceil(results.length / 6)}
                    </span>
                    <button
                      disabled={(page + 1) * 6 >= results.length}
                      onClick={() => setPage(page + 1)}
                    >
                      Next →
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="mega-grid">
                <div className="mega-main">
                  {[...artGroups.map((g) => g.title), "All departments"].map(
                    (x, i) => (
                      <button
                        key={x}
                        aria-pressed={group === i}
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") change(i);
                        }}
                        onClick={() => change(i)}
                      >
                        {x}
                        <ChevronRight size={15} />
                      </button>
                    ),
                  )}
                </div>
                <div className="mega-sub" key={group}>
                  <strong>
                    {art ? artGroups[group].title : "Browse by department"}
                  </strong>
                  <div>
                    {(art
                      ? artGroups[group].groups.map((x) => x.title)
                      : Object.values(groups)
                    ).map((t, i) => (
                      <button
                        key={t}
                        aria-pressed={row === i}
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") setRow(i);
                        }}
                        onClick={(event) => {
                          setRow(i);
                          event.currentTarget.scrollIntoView({
                            block: "nearest",
                            inline: "nearest",
                          });
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <Link href={url} onClick={close}>
                    Explore {art ? selected?.title : groups[dept]}{" "}
                    <ArrowRight size={15} />
                  </Link>
                </div>
                <div className="mega-feature">
                  <strong>
                    Featured in {art ? selected?.title : groups[dept]}
                  </strong>
                  <div>
                    {featured.map((p) => (
                      <Link
                        key={p.href}
                        href={p.href}
                        onClick={close}
                        prefetch={false}
                      >
                        <img src={p.image} alt="" />
                        {p.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div className="mega-foot">
              <Link href="/shop" onClick={close}>
                Shop all products
              </Link>
              <Link href="/business-printing" onClick={close}>
                Business &amp; Event Printing
              </Link>
              <Link href="/wallpaper" onClick={close}>
                All wall art
              </Link>
              <Link href="/wallpaper/studio" onClick={close}>
                Wall studio ↗
              </Link>
              <Link href="/track" onClick={close}>
                Track order
              </Link>
              <Link href="/contact" onClick={close}>
                Contact
              </Link>
            </div>
          </div>
        </>
      )}
    </>
  );
}
