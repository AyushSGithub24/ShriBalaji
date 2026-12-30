import Link from "next/link";
import { getUserSession } from "@/lib/session";
import { customerOrderHistory } from "@/lib/order-storage";
import { money } from "@/app/wallpaper/catalog";
import { customerOrderStatus } from "@/lib/items";
import ManualLookup from "./manual-lookup";

export const metadata = {
  title: "Track your order | Princorr",
  robots: { index: false, follow: false },
};

const pageSize = 10;
const filters = [
  { value: "all", label: "All orders" },
  { value: "active", label: "In progress" },
  { value: "past", label: "Past orders" },
] as const;
const orderDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; order?: string; view?: string }>;
}) {
  const [session, params] = await Promise.all([getUserSession(), searchParams]);
  const view =
    filters.find((filter) => filter.value === params.view)?.value ?? "all";
  function historyLink(filter: typeof view, pageNumber = 1) {
    const query = new URLSearchParams();
    if (filter !== "all") query.set("view", filter);
    if (pageNumber > 1) query.set("page", String(pageNumber));
    return query.size ? "/track?" + query.toString() : "/track";
  }
  const requestedPage = Number(params.page);
  const page =
    Number.isSafeInteger(requestedPage) &&
    requestedPage > 0 &&
    requestedPage <= 10000
      ? requestedPage
      : 1;
  const orders = session
    ? await customerOrderHistory(
        session.userId,
        pageSize + 1,
        (page - 1) * pageSize,
        view,
      ).catch(() => null)
    : [];

  return (
    <div className="commerce tracking">
      <h1>Track your order</h1>
      {session ? (
        <>
          <h2>My orders</h2>
          {!session.userId.startsWith("google:") && (
            <p className="mb-4">
              <a href="/api/auth/google?link=1&next=%2Ftrack">
                Link Google sign-in
              </a>
            </p>
          )}
          <nav className="flex flex-wrap gap-2 mb-4" aria-label="Filter orders">
            {filters.map((filter) => (
              <Link
                key={filter.value}
                href={historyLink(filter.value)}
                aria-current={view === filter.value ? "page" : undefined}
                className={
                  view === filter.value
                    ? "rounded-md border border-accent bg-secondary px-3 py-2 font-semibold"
                    : "rounded-md border px-3 py-2"
                }
              >
                {filter.label}
              </Link>
            ))}
          </nav>
          {orders === null ? (
            <p role="alert">
              We couldn’t load your orders. Refresh the page to try again.
            </p>
          ) : orders.length ? (
            orders.slice(0, pageSize).map((order, index) => (
              <details className="sheet" key={order.id} open={index === 0}>
                <summary>
                  <strong>Order #{order.id.slice(0, 8).toUpperCase()}</strong>
                  {" · "}
                  {customerOrderStatus(order.status)}
                  {" · "}
                  {orderDate.format(new Date(order.created))}
                </summary>
                <div className="mt-4">
                  <ul className="divide-y">
                    {order.items.map((item, line) => (
                      <li className="py-3" key={line}>
                        <div className="flex flex-wrap justify-between gap-2">
                          <strong>
                            {item.name} × {item.quantity}
                          </strong>
                          <span>{money(item.amount)}</span>
                        </div>
                        {item.description !== item.name && (
                          <small>{item.description}</small>
                        )}
                      </li>
                    ))}
                  </ul>
                  <p>
                    <strong>Total {money(order.bill.total)}</strong>
                  </p>
                  {order.shipment && (
                    <div className="offer">
                      <div>
                        Courier <b>{order.shipment.courier}</b>
                        <br />
                        Tracking ID <b>{order.shipment.tracking}</b>
                      </div>
                    </div>
                  )}
                  <ol aria-label="Order status history" className="pt-2">
                    {order.history.map(({ status, at }, step) => (
                      <li className="pt-1" key={step}>
                        {customerOrderStatus(status)} ·{" "}
                        {orderDate.format(new Date(at))}
                      </li>
                    ))}
                  </ol>
                </div>
              </details>
            ))
          ) : (
            <p className="sheet">
              {view === "past"
                ? "No delivered orders on this page."
                : view === "active"
                  ? "No orders in progress on this page."
                  : "No orders on this page. Orders placed while signed in appear here automatically."}
            </p>
          )}
          {(page > 1 || (orders?.length ?? 0) > pageSize) && (
            <nav
              className="flex justify-between gap-4 pb-5"
              aria-label="Order history pages"
            >
              {page > 1 && (
                <Link href={historyLink(view, page - 1)}>← Newer orders</Link>
              )}
              {(orders?.length ?? 0) > pageSize && (
                <Link href={historyLink(view, page + 1)}>Older orders →</Link>
              )}
            </nav>
          )}
          <details className="mb-5" open={!!params.order}>
            <summary className="font-semibold mb-3">
              Look up an order by number
            </summary>
            <ManualLookup />
          </details>
        </>
      ) : (
        <>
          <p className="pb-5">
            <Link href="/login?next=/track">Sign in</Link> to see orders placed
            with your account.
          </p>
          <ManualLookup />
        </>
      )}
    </div>
  );
}
