import type { AdminOrder } from "./admin";

/* Pure helpers for the admin dashboard. No API calls, no invented data —
   everything is computed from the real orders the backend returns. */

export interface DayTotal {
  /** YYYY-MM-DD bucket key. */
  key: string;
  /** Short label, e.g. "12 Nov". */
  label: string;
  /** Sum of paid order totals for that day. */
  total: number;
}

function dayKey(d: Date): string {
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD
}

function dayLabel(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Paid order totals per day for the last `days` days (today included),
 * oldest first. Only orders whose payment is confirmed count — an unpaid
 * order adds nothing until it is marked paid, so the chart stays in sync
 * with payments. Days with no paid orders get total 0. */
export function dailyRevenue(orders: AdminOrder[], days = 14): DayTotal[] {
  const totals = new Map<string, number>();
  for (const o of orders) {
    if (o.status === "cancelled" || o.paymentStatus !== "paid") continue;
    const key = dayKey(new Date(o.createdAt));
    totals.set(key, (totals.get(key) ?? 0) + o.total);
  }
  const out: DayTotal[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    out.push({ key, label: dayLabel(d), total: totals.get(key) ?? 0 });
  }
  return out;
}

function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const CSV_HEADERS = [
  "Order ID",
  "Date",
  "Customer",
  "Phone",
  "Products",
  "Total (₦)",
  "Payment method",
  "Status",
];

/** Orders as a CSV file (headers only when there are no orders). */
export function buildOrdersCsv(orders: AdminOrder[]): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const o of orders) {
    const products = o.items
      .map((item) => `${item.name} x${item.qty}`)
      .join("; ");
    lines.push(
      [
        csvCell(o.id),
        csvCell(new Date(o.createdAt).toLocaleString("en-NG")),
        csvCell(o.customer.name),
        csvCell(o.customer.phone),
        csvCell(products),
        csvCell(o.total),
        csvCell(o.paymentMethod),
        csvCell(o.status),
      ].join(","),
    );
  }
  return lines.join("\n");
}

/** Compact ₦ axis label, e.g. 500000 -> "₦500k", 2500000 -> "₦2.5M". */
export function compactNGN(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `₦${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (n >= 1_000) return `₦${Math.round(n / 1_000)}k`;
  return `₦${n}`;
}
