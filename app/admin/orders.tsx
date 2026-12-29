"use client";
import { useEffect, useState } from "react";
import { stages, type Order } from "@/lib/items";
import { money } from "@/app/wallpaper/catalog";
import { Download, RefreshCw, ArrowRight } from "lucide-react";
const number = (o: Order) => "#" + o.id.slice(0, 8).toUpperCase();
const date = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export default function Orders() {
  const [orders, set] = useState<Order[]>([]),
    [filter, choose] = useState("All"),
    [q, query] = useState(""),
    [id, open] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function load(o?: Order, shipment?: FormData, retry = false) {
    wait(true);
    warn("");
    try {
      const r = await fetch(
        "/api/owner?action=" + (retry ? "retry" : o ? "status" : "orders"),
        o
          ? {
              method: "POST",
              headers: { "x-princorr": "admin" },
              body: JSON.stringify({
                id: o.id,
                status: stages[stages.indexOf(o.status) + 1],
                previous: o.status,
                courier: shipment?.get("courier"),
                tracking: shipment?.get("tracking"),
              }),
            }
          : { cache: "no-store" },
      );
      const data = await r.json();
      if (!r.ok) throw Error(data.message);
      set(data);
      if (o) {
        open(o.id);
        choose("All");
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : "Refresh to try again.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const shown = orders.filter(
    (o) =>
      (filter === "All" || o.status === filter) &&
      [
        number(o),
        ...Object.values(o.customer),
        ...o.items.map((x) => x.description),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const order = shown.find((o) => o.id === id) || shown[0],
    buyer = order?.customer,
    next = order && stages[stages.indexOf(order.status) + 1];
  return (
    <div className="ops">
      <div className="spread">
        <h2>Orders</h2>
        <button
          className="inline-flex gap-2"
          disabled={busy}
          onClick={() => load()}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>
      <div className="stage-tabs">
        {["All", ...stages].map((s) => (
          <button key={s} aria-pressed={s === filter} onClick={() => choose(s)}>
            {s}{" "}
            <b>{orders.filter((o) => s === "All" || o.status === s).length}</b>
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="ops-grid">
        <div className="sheet">
          <input
            type="search"
            placeholder="Order, name, phone or product"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
          <div className="records">
            {shown.map((o) => (
              <button
                key={o.id}
                onClick={() => open(o.id)}
                aria-pressed={o.id === order?.id}
              >
                <div className="spread">
                  <strong>{number(o)}</strong>
                  <b>{money(o.bill.total)}</b>
                </div>
                {o.customer.name}
                <small>
                  {date(o.created)} · {o.status}
                </small>
              </button>
            ))}
          </div>
          {!shown.length && (
            <p>{busy ? "Loading orders…" : "No matching orders."}</p>
          )}
        </div>
        {order ? (
          <div className="sheet">
            <div className="spread">
              <h2>{number(order)}</h2>
              <b className="badge">{order.status}</b>
            </div>
            <small>
              {date(order.created)} · {order.method} ·{" "}
              {order.payment?.paidAt
                ? order.payment.mode === "test"
                  ? "Test payment confirmed"
                  : "Paid"
                : order.payment
                  ? "Awaiting payment"
                  : order.method === "Online"
                    ? "Legacy unpaid order"
                    : "Cash due on delivery"}
            </small>
            <div className="milestones">
              {stages.map((s, i) => (
                <span key={s} data-active={i <= stages.indexOf(order.status)}>
                  {s}
                </span>
              ))}
            </div>
            {order.shipment && (
              <section>
                <h3>
                  {order.shipment.courier} · {order.shipment.tracking}
                </h3>
                <div>Email · {order.shipment.email}</div>
                <div>WhatsApp · {order.shipment.whatsapp}</div>
                <small>
                  Accepted means the provider received the request. Delivery is
                  not confirmed.
                </small>
                {[order.shipment.email, order.shipment.whatsapp].some(
                  (s) =>
                    s === "Not configured" ||
                    s === "Failed" ||
                    (s === "Sending" &&
                      Date.now() - (order.shipment?.attempt || 0) > 30000),
                ) && (
                  <button
                    className="add-row"
                    disabled={busy}
                    onClick={() => load(order, undefined, true)}
                  >
                    Retry unsent updates
                  </button>
                )}
              </section>
            )}
            {next === "Shipped" ? (
              <form
                key={order.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  load(order, new FormData(e.currentTarget));
                }}
              >
                <div className="fields">
                  <label>
                    Courier name
                    <input
                      required
                      name="courier"
                      maxLength={90}
                      placeholder="e.g. Blue Dart"
                    />
                  </label>
                  <label>
                    Tracking ID
                    <input
                      required
                      name="tracking"
                      maxLength={90}
                      placeholder="Waybill number"
                    />
                  </label>
                </div>
                <small>
                  Send a shipping email
                  {buyer.whatsapp
                    ? " and WhatsApp update"
                    : " · WhatsApp not selected"}{" "}
                  when configured.
                </small>
                <button disabled={busy} className="buy">
                  {busy ? "Saving…" : "Mark as Shipped"}
                </button>
              </form>
            ) : (
              next && (
                <button
                  className="buy"
                  disabled={busy}
                  onClick={() => load(order)}
                >
                  Mark as {next}
                  <ArrowRight size={17} />
                </button>
              )
            )}
            <section>
              <h3>Customer & delivery</h3>
              <b>{buyer.name}</b>
              <br />
              <a href={"tel:" + buyer.tel}>{buyer.tel}</a> ·{" "}
              <a href={"mailto:" + buyer.email}>{buyer.email}</a>
              <div>
                {[
                  buyer["address-line1"],
                  buyer["address-line2"],
                  buyer["address-level2"],
                  buyer["address-level1"],
                  buyer["postal-code"],
                ]
                  .filter(Boolean)
                  .join(", ")}
              </div>
              <small>
                WhatsApp updates · {buyer.whatsapp ? "Opted in" : "Off"}
              </small>
            </section>
            <section>
              <h3>Production details</h3>
              {order.items.map((item, i) => (
                <div className="job" key={i}>
                  <div className="spread">
                    <b>
                      {item.name} × {item.quantity}
                    </b>
                    <b>{money(item.amount)}</b>
                  </div>
                  {item.description}
                  <small>Copies of this configuration · {item.copies}</small>
                  {item.files.map((f, j) => (
                    <a
                      key={j}
                      className="file-link"
                      href={
                        "/api/owner?action=download&id=" +
                        order.id +
                        "&line=" +
                        i +
                        "&index=" +
                        j
                      }
                    >
                      <Download size={15} />
                      {f}
                    </a>
                  ))}
                </div>
              ))}
              <div className="spread">
                Subtotal <b>{money(order.bill.subtotal)}</b>
              </div>
              {!!order.bill.bulk && (
                <div className="spread">
                  Bulk discount <b>−{money(order.bill.bulk)}</b>
                </div>
              )}
              {order.bill.code && (
                <div className="spread">
                  {order.bill.code}
                  <b>−{money(order.bill.discount)}</b>
                </div>
              )}
              <div className="spread sum">
                Total <b>{money(order.bill.total)}</b>
              </div>
            </section>
            <details>
              <summary>Status history</summary>
              {order.history.map((h) => (
                <p key={h.status}>
                  {h.status} · {date(h.at)}
                </p>
              ))}
            </details>
          </div>
        ) : (
          <div className="sheet">
            <h2>
              {orders.length ? "No orders in this view" : "Your order queue"}
            </h2>
            <p>
              Submitted checkouts appear here with customer details, artwork and
              production status.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
