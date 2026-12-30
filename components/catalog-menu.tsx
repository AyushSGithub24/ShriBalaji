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
import { artLink, collectionLink } from "@/app/wallpaper/collections";
import { asset } from "@/app/wallpaper/catalog";
export default function CatalogMenu({
  list,
  groups,
}: {
  list: Listing[];
  groups: Record<string, string>;
}) {
  const { designs, rates, artGroups, collections } = useCatalog();
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState(0),
    [row, setRow] = useState(0),
    [query, search] = useState(""),
    [page, setPage] = useState(0);
  const panel = useRef<HTMLDivElement>(null),
    allBtn = useRef<HTMLButtonElement>(null);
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
  function cancel() {
    if (timer.current) clearTimeout(timer.current);
  }
  function close() {
    cancel();
    setOpen(false);
  }
  function show() {
    cancel();
    setGroup(0);
    setRow(0);
    setPage(0);
    search("");
    setOpen(true);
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
      if (!panel.current?.contains(t) && !allBtn.current?.contains(t)) close();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        allBtn.current?.focus();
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
  const triggers = {
    "aria-expanded": open,
    "aria-controls": "mega-shop",
    onClick: () => (open ? close() : show()),
    onMouseEnter: () => {
      cancel();
      if (
        window.matchMedia("(hover:hover) and (min-width:801px)").matches &&
        !open
      )
        timer.current = setTimeout(show, 180);
    },
    onMouseLeave: cancel,
  };
  return (
    <>
      <button
        {...triggers}
        ref={allBtn}
        className="all-link"
        aria-label="Explore"
      >
        <Menu size={22} />
        <span>Explore</span>
        <ChevronDown size={15} />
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
                  allBtn.current?.focus();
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
                      <Link
                        key={t}
                        className="mega-category-link"
                        data-highlighted={row === i}
                        href={
                          art
                            ? collectionLink(artGroups[group].groups[i].slug)
                            : departments[i] === "prints"
                              ? "/wallpaper"
                              : "/category/" + departments[i]
                        }
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") setRow(i);
                        }}
                        onFocus={() => setRow(i)}
                        onClick={close}
                      >
                        {t}
                        <ArrowRight aria-hidden="true" size={15} />
                      </Link>
                    ))}
                  </div>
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
              <Link href="/collections" onClick={close}>
                All collections
              </Link>
              <Link href="/wall-sets" onClick={close}>
                Poster sets
              </Link>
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
