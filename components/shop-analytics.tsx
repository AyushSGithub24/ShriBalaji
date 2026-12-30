"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { attribution, campaignValue, shopPath } from "@/lib/analytics-shared";
import { deviceId } from "./device-files";

type Choice = "allow" | "decline";
const preference = "princorr-analytics-preference";
const session = "princorr-analytics-session";

export function analyticsAttribution() {
  try {
    if (localStorage.getItem(preference) !== "allow") return null;
    const result = attribution.safeParse(
      JSON.parse(sessionStorage.getItem(session) ?? "null"),
    );
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function start(params: URLSearchParams) {
  if (analyticsAttribution()) return;
  function value(name: string, fallback: string) {
    const parsed = campaignValue.safeParse(params.get(name)?.toLowerCase());
    return parsed.success ? parsed.data : fallback;
  }
  let referrer = "";
  try {
    referrer = new URL(document.referrer).hostname;
  } catch {}
  sessionStorage.setItem(
    session,
    JSON.stringify({
      visit: deviceId(),
      source: value(
        "utm_source",
        /(?:^|\.)instagram\.com$/.test(referrer) ? "instagram" : "direct",
      ),
      medium: value("utm_medium", "none"),
      campaign: value("utm_campaign", "unlabelled"),
    }),
  );
}

export function reportShopEvent(
  type: "view" | "click" | "bag",
  target?: string,
) {
  const data = analyticsAttribution();
  if (!data || !shopPath.safeParse(location.pathname).success) return;
  void fetch("/api/analytics", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json", "x-princorr": "analytics" },
    body: JSON.stringify({ ...data, type, page: location.pathname, target }),
  }).catch(() => {});
}

export default function ShopAnalytics() {
  const path = usePathname();
  const [choice, setChoice] = useState<Choice | "prompt" | null>(null);
  const lastView = useRef("");
  const arrival = useRef<URLSearchParams | null>(null);
  useEffect(() => {
    arrival.current = new URLSearchParams(location.search);
    try {
      const saved = localStorage.getItem(preference);
      setChoice(saved === "allow" || saved === "decline" ? saved : "prompt");
    } catch {}
    function change() {
      setChoice("prompt");
    }
    window.addEventListener("princorr-analytics-settings", change);
    return () =>
      window.removeEventListener("princorr-analytics-settings", change);
  }, []);

  useEffect(() => {
    if (choice !== "allow" || !shopPath.safeParse(path).success) return;
    try {
      start(arrival.current ?? new URLSearchParams(location.search));
    } catch {
      return;
    }
    if (lastView.current !== path) {
      lastView.current = path;
      reportShopEvent("view");
    }
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const control = event.target.closest<HTMLElement>(
        "[data-shop-click],a[href]",
      );
      if (!control) return;
      const flagged = control.dataset.shopClick;
      if (flagged) {
        reportShopEvent("click", flagged);
        return;
      }
      if (
        control instanceof HTMLAnchorElement &&
        control.origin === location.origin &&
        shopPath.safeParse(control.pathname).success
      )
        reportShopEvent("click", control.pathname);
    }
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [choice, path]);

  if (choice !== "prompt" || path.startsWith("/admin")) return null;
  function choose(next: Choice) {
    try {
      localStorage.setItem(preference, next);
      if (next === "decline") {
        sessionStorage.removeItem(session);
        lastView.current = "";
      }
      setChoice(next);
    } catch {
      setChoice("decline");
    }
  }
  return (
    <aside className="analytics-consent" aria-label="Shop analytics">
      <p>
        Allow anonymous shop analytics to help us improve browsing and checkout?{" "}
        <a className="underline" href="/privacy-policy">
          Privacy policy
        </a>
      </p>
      <div>
        <button onClick={() => choose("decline")}>No thanks</button>
        <button onClick={() => choose("allow")}>Allow analytics</button>
      </div>
    </aside>
  );
}

export function AnalyticsSettings() {
  return (
    <button
      className="text-left hover:underline"
      onClick={() =>
        window.dispatchEvent(new Event("princorr-analytics-settings"))
      }
    >
      Analytics preferences
    </button>
  );
}
