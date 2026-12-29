"use client";
import { useEffect, useState } from "react";
import { money } from "@/app/wallpaper/catalog";

type Counts = {
  visits: number;
  product: number;
  bag: number;
  checkout: number;
  paid: number;
  cod: number;
};
type Report = {
  visits: number;
  paidOrders: number;
  codOrders: number;
  revenue: number;
  campaigns: [string, Counts][];
  clicks: [string, number][];
  journeys: [string, number][];
};

export default function Traffic() {
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  async function load() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/owner?action=analytics", {
        cache: "no-store",
      });
      if (!response.ok) throw Error();
      setReport(await response.json());
    } catch {
      setError("Could not load analytics. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  function ranked(title: string, rows: [string, number][]) {
    return (
      <section className="sheet">
        <h2>{title}</h2>
        {rows.length ? (
          <ol>
            {rows.map(([label, amount]) => (
              <li key={label}>
                <span>{label}</span>
                <b>{amount}</b>
              </li>
            ))}
          </ol>
        ) : (
          <p>Waiting for activity.</p>
        )}
      </section>
    );
  }
  return (
    <div className="traffic-report">
      <div className="spread">
        <div>
          <h2>Analytics</h2>
          <p>
            Last 30 days. Traffic comes from shoppers who allow analytics. Order
            totals include all live paid orders and COD orders.
          </p>
        </div>
        <button disabled={busy} onClick={load}>
          {busy ? "Loading…" : "Refresh"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {report && (
        <>
          <dl className="traffic-totals">
            <div>
              <dt>Tracked visits</dt>
              <dd>{report.visits}</dd>
            </div>
            <div>
              <dt>Online orders paid</dt>
              <dd>{report.paidOrders}</dd>
            </div>
            <div>
              <dt>COD orders placed</dt>
              <dd>{report.codOrders}</dd>
            </div>
            <div>
              <dt>Online revenue</dt>
              <dd>{money(report.revenue)}</dd>
            </div>
          </dl>
          <section className="sheet">
            <h2>Campaign funnel</h2>
            <p>
              Visits by stage. Online paid excludes test transactions. COD is
              shown separately because payment is due on delivery.
            </p>
            {report.campaigns.length ? (
              <div className="traffic-table">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Source / medium / campaign",
                        "Visits",
                        "Product viewed",
                        "Added to bag",
                        "Checkout",
                        "Paid",
                        "COD",
                      ].map((label) => (
                        <th scope="col" key={label}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.campaigns.map(([name, row]) => (
                      <tr key={name}>
                        <th scope="row">{name}</th>
                        <td>{row.visits}</td>
                        <td>{row.product}</td>
                        <td>{row.bag}</td>
                        <td>{row.checkout}</td>
                        <td>{row.paid}</td>
                        <td>{row.cod}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No tracked visits yet.</p>
            )}
          </section>
          {ranked("Most clicked", report.clicks)}
          {ranked("Common browsing paths", report.journeys)}
        </>
      )}
    </div>
  );
}
