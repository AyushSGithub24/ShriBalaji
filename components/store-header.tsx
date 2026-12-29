"use client";
import { useListings } from "./live-catalog";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Moon, Sun, User, LogOut } from "lucide-react";
import { useTheme } from "next-themes";

import ProductMenu from "./catalog-menu";
import { ShopBag } from "./shop-bag";
import type { Listing } from "@/lib/store";
export function Header({
  list: original,
  groups,
}: {
  list: Listing[];
  groups: Record<string, string>;
}) {
  const list = useListings(original);
  const [name, setName] = useState("");
  const [ready, setReady] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const dark = ready && resolvedTheme === "dark";
  useEffect(() => {
    setReady(true);
    const refresh = () =>
      fetch("/api/auth/session", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((u) => setName(u?.userName || ""))
        .catch(() => setName(""));
    refresh();
    window.addEventListener("session-updated", refresh);
    return () => window.removeEventListener("session-updated", refresh);
  }, []);
  return (
    <header className="store-header">
      <nav>
        <Link href="/" className="brand">
          <img src="/princorr/mark.svg" alt="" width="31" height="31" />
          Princorr
        </Link>
        <ProductMenu list={list} groups={groups} />
        <Link
          href="/business-printing"
          className="business-nav"
          aria-label="Business & Event Printing"
        >
          <span>Business &amp; Event Printing</span>
          <span>Business printing</span>
        </Link>
        <div className="quick">
          <Link href="/wallpaper/studio">Wall studio</Link>
          <Link href="/track">Track order</Link>
        </div>
        <div className="tools">
          <button
            aria-label="Toggle dark mode"
            onClick={() => setTheme(dark ? "light" : "dark")}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {name ? (
            <button
              title={"Log out " + name}
              aria-label="Logout"
              onClick={async () => {
                if ((await fetch("/api/auth/logout", { method: "POST" })).ok) {
                  setName("");
                  location.assign("/login");
                }
              }}
            >
              <LogOut size={18} />
            </button>
          ) : (
            <Link aria-label="Login" href="/login">
              <User size={19} />
            </Link>
          )}
          <ShopBag />
        </div>
      </nav>
    </header>
  );
}
