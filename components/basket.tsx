"use client";
import { deviceId, designsCache } from "./device-files";
import { payOnline } from "./pay-online";
import { analyticsAttribution } from "./shop-analytics";
import type { CheckoutContact } from "@/lib/customer-accounts";
import { addressLabel, type DeliveryAddress } from "@/lib/delivery-address";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Minus,
  Plus,
  Trash2,
  Tag,
  ShoppingBag,
  CheckCircle2,
} from "lucide-react";
import { getBag, putBag, type Item } from "./shop-bag";
import { asset, designs, money } from "@/app/wallpaper/catalog";
import { customerOrderStatus } from "@/lib/items";
type Bill = {
  wall: number;
  deals: { name: string; percent: number; amount: number }[];
  subtotal: number;
  total: number;
  amounts: number[];
  bulk: number;
  prints: number;
  percent: number;
  code: string;
  discount: number;
  next?: { min: number; percent: number };
};
function thumb(i: Item) {
  const s = i.selection;
  return (
    i.proof ||
    i.image ||
    (s && "award" in s
      ? asset(s.award)
      : s && "slug" in s
        ? asset(s.slug)
        : asset(
            designs.find((d) => i.description.startsWith(d.name))?.id ?? "mark",
          ).replace("mark.webp", "mark.svg"))
  );
}
export default function Basket({
  checkout,
  paymentMode,
  contact,
  addresses = [],
  signedIn = false,
}: {
  checkout: boolean;
  paymentMode?: "test" | "live";
  contact?: CheckoutContact;
  addresses?: DeliveryAddress[];
  signedIn?: boolean;
}) {
  const [items, set] = useState<Item[] | null>(null),
    [bill, update] = useState<Bill | null>(null),
    [draft, input] = useState(""),
    [code, apply] = useState(""),
    [error, warn] = useState(""),
    [method, pay] = useState(paymentMode ? "Online" : "Cash on delivery"),
    [tick, retry] = useState(0);
  const router = useRouter();
  const [addressChoice, setAddressChoice] = useState(
    addresses.length ? "0" : "new",
  );
  const selectedAddress =
    addressChoice === "new" ? undefined : addresses[Number(addressChoice)];
  const [receipt, confirm] = useState(""),
    [sending, busy] = useState(false);
  useEffect(() => {
    function load() {
      set(getBag());
      apply(sessionStorage.getItem("voucher") || "");
    }
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);
  useEffect(() => {
    update(null);
    warn("");
    if (!items?.length) return;
    const control = new AbortController();
    fetch("/api/checkout", {
      method: "POST",
      signal: control.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines: items.map((i) => i.selection),
        copies: items.map((i) => i.copies || 1),
        code,
      }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (control.signal.aborted) return;
        if (!r.ok) {
          warn(
            "Check your items. Remove older designs without a price and add them again.",
          );
          return;
        }
        update(d);
        sessionStorage.setItem("voucher", d.code);
        if (code && !d.code)
          warn("This code is invalid or no longer available.");
        if (d.code) input("");
      })
      .catch(() => {
        if (!control.signal.aborted)
          warn("Could not check the price. Please retry.");
      });
    return () => control.abort();
  }, [items, code, tick]);
  function change(next: Item[]) {
    if (putBag(next)) {
      update(null);
      set(next);
      if (!next.length) sessionStorage.removeItem("voucher");
    }
  }
  if (receipt)
    return (
      <section className="commerce empty">
        <CheckCircle2 className="mx-auto mb-5" />
        <h1>Order saved</h1>
        <b>
          #{receipt.slice(0, 8).toUpperCase()} ·{" "}
          {customerOrderStatus("Pending")}
        </b>
        <p>
          {method === "Online"
            ? paymentMode === "test"
              ? "Test payment confirmed. "
              : "Payment confirmed. "
            : "Cash is due on delivery. "}
          Save this number to track your order.
        </p>
        <a href={"/track?order=" + receipt.slice(0, 8)}>Track your order →</a>
        <a className="buy" href="/">
          Continue shopping
        </a>
      </section>
    );
  if (!items) return <div className="commerce">Loading bag…</div>;
  if (!items.length)
    return (
      <section className="commerce empty">
        <ShoppingBag size={46} />
        <h1>Your bag is empty</h1>
        <a className="buy" href="/">
          Explore the shop <ArrowRight />
        </a>
      </section>
    );
  const lines = (
    <div className={checkout ? "mini" : ""}>
      {items.map((item, i) => {
        const [title, ...spec] = item.description.split(" · "),
          n = item.copies || 1;
        return (
          <div className="line" key={i}>
            <img src={thumb(item)} alt="" />
            <div className="grow">
              <b>{title}</b>
              <small>{spec.join(" · ")}</small>
              {item.files?.map((f) => (
                <small key={f.key}>Attached · {f.name}</small>
              ))}
              {item.proof && (
                <a download="Princorr-proof.jpg" href={item.proof}>
                  Save proof
                </a>
              )}
              {checkout ? (
                <small>Qty {n}</small>
              ) : (
                <div className="adjust">
                  <div>
                    <button
                      type="button"
                      disabled={n <= 1}
                      aria-label="Decrease quantity"
                      onClick={() =>
                        change(
                          items.map((x, j) =>
                            i === j ? { ...x, copies: n - 1 } : x,
                          ),
                        )
                      }
                    >
                      <Minus size={15} />
                    </button>
                    {n}
                    <button
                      type="button"
                      disabled={n >= 999}
                      aria-label="Increase quantity"
                      onClick={() =>
                        change(
                          items.map((x, j) =>
                            i === j ? { ...x, copies: n + 1 } : x,
                          ),
                        )
                      }
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => change(items.filter((_, j) => i !== j))}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
            <b>{bill ? money(bill.amounts[i]) : "…"}</b>
          </div>
        );
      })}
    </div>
  );
  function redeem() {
    if (draft.trim()) {
      apply(draft.trim());
      retry((t) => t + 1);
      update(null);
    }
  }
  return (
    <section className="commerce">
      <h1>{checkout ? "Checkout" : "Your bag"}</h1>
      <form
        className="split"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!bill) return;
          if (!checkout) {
            router.push("/checkout");
            return;
          }
          if (sending) return;
          busy(true);
          warn("");
          try {
            const form = new FormData(e.currentTarget);
            form.set("method", method);
            form.set(
              "payload",
              JSON.stringify({
                lines: items.map((i) => i.selection),
                copies: items.map((i) => i.copies || 1),
                code: bill.code,
                bill,
                descriptions: items.map((i) => i.description),
              }),
            );
            let id = deviceId();
            if (method === "Online") {
              if (!crypto.subtle)
                throw Error("Open checkout over HTTPS to pay online.");
              const bytes = new TextEncoder().encode(
                JSON.stringify([...form.entries()]),
              );
              const digest = await crypto.subtle.digest("SHA-256", bytes);
              const fingerprint = Array.from(new Uint8Array(digest), (byte) =>
                byte.toString(16).padStart(2, "0"),
              ).join("");
              const saved = sessionStorage.getItem("checkout-attempt");
              if (saved?.startsWith(fingerprint + ":")) id = saved.slice(65);
              sessionStorage.setItem(
                "checkout-attempt",
                fingerprint + ":" + id,
              );
            }
            form.set("id", id);
            const campaign = analyticsAttribution();
            if (campaign) form.set("attribution", JSON.stringify(campaign));
            let size = 0;
            for (const [i, item] of items.entries()) {
              for (const f of item.files || []) {
                const found = await (await designsCache()).match(f.key);
                if (!found)
                  throw Error("Missing design. Remove and add the item again.");
                const file = await found.blob();
                size += file.size;
                form.append("line" + i, file, f.name);
              }
              if (item.proof) {
                const proof = await (await fetch(item.proof)).blob();
                size += proof.size;
                form.append("line" + i, proof, "Design-proof.jpg");
              }
            }
            if (size > 60000000)
              throw Error(
                "Designs exceed 60 MB. Split this order into smaller batches.",
              );
            const r = await fetch("/api/checkout", {
              method: "POST",
              headers: { "x-princorr": "checkout" },
              body: form,
            });
            const d = await r.json();
            if (r.status === 409) {
              if (d.resetAttempt) sessionStorage.removeItem("checkout-attempt");
              retry((t) => t + 1);
              alert(d.message);
              return;
            }
            if (!r.ok) throw Error(d.message);
            if (method === "Online" && !d.paid) {
              if (!d.payment) throw Error("Online payment is unavailable.");
              await payOnline(d.id, d.payment, form);
            }
            sessionStorage.removeItem("checkout-attempt");
            sessionStorage.removeItem("voucher");
            putBag([]);
            confirm(d.id);
          } catch (e) {
            warn(e instanceof Error ? e.message : "Try again.");
          } finally {
            busy(false);
          }
        }}
      >
        {checkout ? (
          <div>
            <div className="sheet">
              <h2>Your details</h2>
              {addresses.length > 0 && (
                <label className="block mb-4">
                  Delivery address
                  <select
                    value={addressChoice}
                    onChange={(event) => setAddressChoice(event.target.value)}
                  >
                    {addresses.map((address, index) => (
                      <option key={index} value={index}>
                        {addressLabel(address)}
                      </option>
                    ))}
                    <option value="new">Add a new address</option>
                  </select>
                </label>
              )}
              <div className="fields">
                {[
                  ["Phone", "tel", "tel"],
                  ["Full name", "name", "text"],
                  ["Email", "email", "email"],
                  ["PIN code", "postal-code", "text"],
                  ["City", "address-level2", "text"],
                  ["State", "address-level1", "text"],
                  ["Street address", "address-line1", "text"],
                  ["Landmark (optional)", "address-line2", "text"],
                ].map(([label, id, type], i) => (
                  <label
                    key={i < 3 ? id : id + addressChoice}
                    className={[2, 5, 6, 7].includes(i) ? "wide" : ""}
                  >
                    {label}
                    <input
                      name={id}
                      type={type}
                      required={i !== 7}
                      autoComplete={id}
                      defaultValue={
                        id === "name" || id === "email" || id === "tel"
                          ? contact?.[id]
                          : selectedAddress?.[id as keyof DeliveryAddress]
                      }
                      placeholder={
                        [
                          "10-digit mobile number",
                          "First and last name",
                          "you@example.com",
                          "6 digits",
                          "City",
                          "State",
                          "Flat, building, street",
                          "Nearby landmark",
                        ][i]
                      }
                      inputMode={i === 3 ? "numeric" : undefined}
                      pattern={
                        i === 0
                          ? "[6-9][0-9]{9}"
                          : i === 3
                            ? "[1-9][0-9]{5}"
                            : undefined
                      }
                    />
                  </label>
                ))}
              </div>
              {signedIn && (
                <p>
                  Enter or edit the delivery address for this order. It will be
                  saved after the order is placed.
                </p>
              )}
              <label className="opt">
                <input type="checkbox" name="whatsapp" />
                Send delivery updates on WhatsApp
              </label>
            </div>
            <div className="sheet">
              <h2>Payment method</h2>
              <div className="fields">
                {(paymentMode
                  ? ["Online", "Cash on delivery"]
                  : ["Cash on delivery"]
                ).map((m) => (
                  <label className="payment" key={m}>
                    <input
                      type="radio"
                      name="payment"
                      checked={method === m}
                      onChange={() => pay(m)}
                    />
                    {m}
                    <small>
                      {m === "Cash on delivery"
                        ? "Pay when your parcel arrives"
                        : "UPI, cards or net banking"}
                    </small>
                  </label>
                ))}
              </div>
              {paymentMode === "test" && (
                <p>Razorpay test mode. Use test payment details.</p>
              )}
              {!paymentMode && <p>Online payment is currently unavailable.</p>}
            </div>
          </div>
        ) : (
          <div className="sheet">
            <div className="spread">
              <h2>
                Items (
                {items.reduce((sum, item) => sum + (item.copies || 1), 0)})
              </h2>
              <a href="/">Keep shopping ↗</a>
            </div>
            {lines}
            <p>
              Quantity repeats the complete design or pack. Your designs are
              sent to the store when you submit the order.
            </p>
          </div>
        )}
        <aside className="sheet recap">
          <div className="spread">
            <h2>Order summary</h2>
            {checkout && <a href="/cart">Edit bag</a>}
          </div>
          {checkout && lines}
          {bill && (
            <>
              <div className="spread">
                <span>Subtotal</span>
                {money(bill.subtotal)}
              </div>
              {bill.deals.map((d, i) => (
                <div key={i} className="spread saving">
                  {d.name} · {d.percent}% off <b>−{money(d.amount)}</b>
                </div>
              ))}
              {bill.percent > 0 && (
                <div className="spread saving">
                  Bulk savings · {bill.percent}% <b>−{money(bill.wall)}</b>
                </div>
              )}
              {!checkout && bill.next && (
                <div className="offer">
                  <Tag size={16} />
                  Add {bill.next.min - bill.prints} more wall print
                  {bill.next.min - bill.prints === 1 ? "" : "s"} for{" "}
                  {bill.next.percent}% off prints.
                </div>
              )}
              <div className="spread">
                Shipping &amp; taxes{" "}
                <span>{paymentMode === "live" ? "Included" : "Excluded"}</span>
              </div>
              {bill.code ? (
                <div className="spread saving">
                  <button type="button" onClick={() => apply("")}>
                    {bill.code} · Remove
                  </button>
                  −{money(bill.discount)}
                </div>
              ) : (
                <div className="coupon">
                  <input
                    aria-label="Coupon code"
                    placeholder="Coupon code"
                    value={draft}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        redeem();
                      }
                    }}
                    onChange={(e) => input(e.target.value.toUpperCase())}
                  />
                  <button
                    type="button"
                    disabled={!draft.trim()}
                    onClick={redeem}
                  >
                    Apply
                  </button>
                </div>
              )}
              <div className="spread sum">
                Total <strong>{money(bill.total)}</strong>
              </div>
            </>
          )}
          {error && (
            <p role="alert">
              {error}{" "}
              {!bill && (
                <button type="button" onClick={() => retry((t) => t + 1)}>
                  Retry
                </button>
              )}
            </p>
          )}
          {checkout && (
            <p>
              Record an unboxing video before opening your parcel for damaged or
              missing item claims.{" "}
              <a href="/replacement-policy" target="_blank">
                Replacement policy
              </a>
            </p>
          )}
          {
            <button
              className="buy"
              disabled={!bill || sending}
              data-shop-click={
                checkout
                  ? method === "Online"
                    ? "pay-online"
                    : "place-cod"
                  : "checkout"
              }
            >
              {sending
                ? "Processing…"
                : checkout
                  ? method === "Online"
                    ? "Pay online"
                    : "Place COD order"
                  : "Checkout"}{" "}
              {bill && money(bill.total)} <ArrowRight size={18} />
            </button>
          }
          <p>
            {paymentMode !== "live" && "Sample prices · "}
            <a href="/shipping-policy" target="_blank">
              Shipping policy
            </a>
            {checkout && (
              <>
                {" "}
                ·{" "}
                <a href="/privacy-policy" target="_blank">
                  Privacy policy
                </a>
              </>
            )}
          </p>
        </aside>
      </form>
    </section>
  );
}
