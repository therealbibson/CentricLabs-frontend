"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import {
  IconBox,
  IconCart,
  IconCurrency,
  IconDownload,
  IconFile,
  IconPlus,
  OrderStatusPill,
} from "@/components/admin-ui";
import {
  fetchAdminOrders,
  fetchAdminStats,
  type AdminOrder,
  type AdminStats,
} from "@/lib/admin";
import { formatNGN } from "@/lib/api";
import {
  buildOrdersCsv,
  compactNGN,
  dailyRevenue,
} from "@/lib/admin-dashboard";

const todayLabel = new Date().toLocaleDateString("en-NG", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Line chart of daily revenue for the last 14 days (real order data). */
function RevenueChart({ orders }: { orders: AdminOrder[] }) {
  const days = useMemo(() => dailyRevenue(orders, 14), [orders]);
  const max = Math.max(...days.map((d) => d.total), 0);
  const total = days.reduce((sum, d) => sum + d.total, 0);

  if (total === 0) {
    return (
      <div className="flex min-h-44 items-center justify-center rounded-xl bg-mist p-6 text-center text-sm text-slate">
        No paid orders in the last 14 days — revenue will appear here
        once orders are paid.
      </div>
    );
  }

  const W = 560;
  const H = 200;
  const padL = 52;
  const padR = 12;
  const padT = 12;
  const padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const niceMax = Math.max(1, Math.ceil(max / 4));
  const yMax = niceMax * 4;
  const x = (i: number) =>
    padL + (days.length === 1 ? innerW / 2 : (i / (days.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - (v / yMax) * innerH;
  const points = days.map((d, i) => `${x(i)},${y(d.total)}`).join(" ");
  const area = `${padL},${y(0)} ${points} ${x(days.length - 1)},${y(0)}`;
  const gridValues = [0, 1, 2, 3, 4].map((i) => (yMax / 4) * i);

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Revenue over the last 14 days, total ${formatNGN(total)}`}
      >
        {gridValues.map((v) => (
          <g key={v}>
            <line
              x1={padL}
              x2={W - padR}
              y1={y(v)}
              y2={y(v)}
              stroke="#e4e8ed"
              strokeWidth="1"
            />
            <text
              x={padL - 8}
              y={y(v) + 4}
              textAnchor="end"
              fontSize="11"
              fill="#5b6774"
            >
              {compactNGN(v)}
            </text>
          </g>
        ))}
        <polygon points={area} fill="#9c6b23" fillOpacity="0.08" />
        <polyline
          points={points}
          fill="none"
          stroke="#9c6b23"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {days.map((d, i) => (
          <circle key={d.key} cx={x(i)} cy={y(d.total)} r="3.5" fill="#9c6b23" />
        ))}
        {days.map((d, i) =>
          i % 3 === 0 || i === days.length - 1 ? (
            <text
              key={d.key}
              x={x(i)}
              y={H - 8}
              textAnchor="middle"
              fontSize="11"
              fill="#5b6774"
            >
              {d.label}
            </text>
          ) : null,
        )}
      </svg>
      <p className="mt-2 flex items-center gap-2 text-xs text-slate">
        <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-copper" />
        Revenue · {formatNGN(total)} in the last 14 days (excluding
        cancelled orders)
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Background refresh — the numbers load once on mount, so an order
  // or quote that arrives while this page sits open never shows up
  // until the data is fetched again. Refreshing keeps the page on
  // screen (no loading flash) and runs every minute, plus whenever
  // the tab comes back into view. Same cadence as the notification
  // bell and the Orders page.
  const refresh = useCallback(() => {
    setRefreshing(true);
    void fetchAdminStats()
      .then(setStats)
      .catch((err: Error) => setError(err.message));
    void fetchAdminOrders()
      .then(setOrders)
      .catch((err: Error) => setError(err.message))
      .finally(() => setRefreshing(false));
  }, []);

  useEffect(() => {
    void fetchAdminStats()
      .then(setStats)
      .catch((err: Error) => setError(err.message));
    void fetchAdminOrders()
      .then(setOrders)
      .catch((err: Error) => setError(err.message));
    const timer = window.setInterval(refresh, 60_000);
    const onFocus = () => refresh();
    const onVisible = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  function exportCsv() {
    const csv = buildOrdersCsv(orders);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "centriclabs-orders.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const statCards = stats
    ? [
        {
          label: "Total Products",
          value: String(stats.totalProducts),
          href: "/admin/products",
          icon: IconBox,
        },
        {
          label: "Total Orders",
          value: String(stats.totalOrders),
          href: "/admin/orders",
          icon: IconCart,
        },
        {
          label: "Revenue",
          value: formatNGN(stats.revenue),
          href: "/admin/orders",
          icon: IconCurrency,
        },
        {
          label: "Pending Quotes",
          value: String(stats.pendingQuotes),
          href: "/admin/quotes",
          icon: IconFile,
        },
      ]
    : [];

  return (
    <AdminShell>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Dashboard
          </h1>
          <p className="mt-2 text-slate">
            Here&rsquo;s what&rsquo;s happening with Centric Labs today ·{" "}
            {todayLabel}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm font-semibold transition hover:border-ink disabled:opacity-50 sm:px-4"
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm font-semibold transition hover:border-ink sm:px-4"
          >
            <IconDownload />
            Export CSV
          </button>
          <Link
            href="/admin/products"
            className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-lg bg-copper px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-copper/90 sm:col-span-1"
          >
            <IconPlus />
            Add Product
          </Link>
        </div>
      </div>

      {error && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
          {error}
        </p>
      )}

      {!stats && !error && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl border border-line bg-surface p-5 shadow-sm"
            >
              <div className="h-10 w-10 rounded-xl bg-mist" />
              <div className="mt-4 h-4 w-1/2 rounded bg-mist" />
              <div className="mt-2 h-8 w-2/3 rounded bg-mist" />
            </div>
          ))}
        </div>
      )}

      {stats && (
        <>
          {/* Stat cards */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-copper/10 text-copper">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="mt-4 text-sm text-slate">{card.label}</p>
                  <p className="mt-1 break-words font-display text-xl font-extrabold tracking-tight sm:text-3xl">
                    {card.value}
                  </p>
                </Link>
              );
            })}
          </div>

          {/* Chart + low stock */}
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-extrabold">
                  Revenue — Last 14 days
                </h2>
                <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-slate">
                  Excludes cancelled orders
                </span>
              </div>
              <div className="mt-5">
                <RevenueChart orders={orders} />
              </div>
            </section>

            <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-extrabold">
                  Low-Stock Items
                </h2>
                <Link
                  href="/admin/products"
                  className="text-sm font-semibold text-copper hover:underline"
                >
                  View inventory
                </Link>
              </div>
              {stats.lowStock.length === 0 ? (
                <p className="mt-4 text-sm text-slate">
                  Nothing low on stock.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {stats.lowStock.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href="/admin/products"
                          className="block truncate font-semibold hover:underline"
                        >
                          {p.name}
                        </Link>
                        <p className="text-xs text-slate">
                          {p.category} · {formatNGN(p.price)}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                        {p.stock} left
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href="/admin/products"
                className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-copper/40 px-4 py-2.5 text-sm font-semibold text-copper transition hover:bg-copper/10"
              >
                <IconPlus />
                Restock Items
              </Link>
            </section>
          </div>

          {/* Recent orders */}
          <section className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold">
                Recent Orders
              </h2>
              <Link
                href="/admin/orders"
                className="text-sm font-semibold text-copper hover:underline"
              >
                View all
              </Link>
            </div>
            {recentOrders.length === 0 ? (
              <p className="mt-4 text-sm text-slate">
                No orders yet — orders from the checkout will show here.
              </p>
            ) : (
              <>
                {/* Desktop table */}
                <div className="mt-4 hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs text-slate">
                        <th className="py-2 pr-4 font-semibold">Order ID</th>
                        <th className="py-2 pr-4 font-semibold">Customer</th>
                        <th className="py-2 pr-4 font-semibold">Product</th>
                        <th className="py-2 pr-4 font-semibold">Amount</th>
                        <th className="py-2 pr-4 font-semibold">Status</th>
                        <th className="py-2 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentOrders.map((o) => (
                        <tr key={o.id} className="border-b border-line last:border-0">
                          <td className="py-3 pr-4 font-mono text-xs font-semibold">
                            {o.id}
                          </td>
                          <td className="py-3 pr-4">{o.customer.name}</td>
                          <td className="py-3 pr-4">
                            {o.items[0]?.name ?? "—"}
                            {o.items.length > 1
                              ? ` +${o.items.length - 1} more`
                              : ""}
                          </td>
                          <td className="py-3 pr-4 font-bold">
                            {formatNGN(o.total)}
                          </td>
                          <td className="py-3 pr-4">
                            <OrderStatusPill status={o.status} />
                          </td>
                          <td className="py-3 text-xs text-slate">
                            {new Date(o.createdAt).toLocaleDateString("en-NG", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Mobile cards */}
                <ul className="mt-4 space-y-3 md:hidden">
                  {recentOrders.map((o) => (
                    <li
                      key={o.id}
                      className="rounded-xl border border-line bg-mist/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-semibold">
                            {o.id}
                          </p>
                          <p className="mt-1 truncate text-sm">
                            {o.customer.name} ·{" "}
                            {o.items[0]?.name ?? "—"}
                            {o.items.length > 1
                              ? ` +${o.items.length - 1} more`
                              : ""}
                          </p>
                          <p className="mt-1 text-xs text-slate">
                            {formatNGN(o.total)} ·{" "}
                            {new Date(o.createdAt).toLocaleDateString("en-NG", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                        <OrderStatusPill status={o.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </>
      )}
    </AdminShell>
  );
}
