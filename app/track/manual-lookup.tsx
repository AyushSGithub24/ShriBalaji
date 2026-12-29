"use client";
import { useEffect, useState } from "react";
import { customerOrderStatus, stages, type Order } from "@/lib/items";
import { Check, Package } from "lucide-react";
export default function ManualLookup() {
  const [id, number] = useState(""),
    [contact, enter] = useState(""),
    [error, warn] = useState(""),
    [loading, busy] = useState(false),
    [order, set] = useState<Pick<
      Order,
      "status" | "history" | "shipment"
    > | null>(null);
  useEffect(() => {
    number(
      new URLSearchParams(location.search).get("order")?.toUpperCase() || "",
    );
  }, []);
  return (
    <>
      <form
        className="sheet"
        onSubmit={async (e) => {
          e.preventDefault();
          warn("");
          busy(true);
          set(null);
          try {
            const r = await fetch("/api/track", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ order: id, contact }),
              }),
              d = await r.json();
            if (!r.ok) warn(d.message);
            else set(d);
          } catch {
            warn("Unable to reach the shop. Please try again.");
          } finally {
            busy(false);
          }
        }}
      >
        <label>
          Order number
          <input
            required
            placeholder="8 characters from your receipt"
            value={id}
            disabled={loading}
            onChange={(e) => {
              set(null);
              number(e.target.value.toUpperCase());
            }}
          />
        </label>
        <label>
          Phone or email used at checkout
          <input
            required
            value={contact}
            disabled={loading}
            onChange={(e) => {
              set(null);
              enter(e.target.value);
            }}
          />
        </label>
        <button className="buy" disabled={loading}>
          <Package size={18} />
          {loading ? "Checking…" : order ? "Refresh status" : "Track order"}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
      {order && (
        <section className="sheet" aria-live="polite">
          <h2>{customerOrderStatus(order.status)}</h2>
          {order.shipment && (
            <div className="offer">
              <div>
                Courier <b>{order.shipment.courier}</b>
                <br />
                Tracking ID <b>{order.shipment.tracking}</b>
                <small>Use this ID on the courier’s website.</small>
              </div>
            </div>
          )}
          {stages.map((s) => {
            const h = order.history.find((v) => v.status === s);
            return (
              <div className="track-step" data-ready={!!h} key={s}>
                <i>{h && <Check size={15} />}</i>
                <b>{customerOrderStatus(s)}</b>
                {h && (
                  <small>
                    {new Date(h.at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </small>
                )}
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
