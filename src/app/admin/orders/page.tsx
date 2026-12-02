"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader, OrderStatusPill } from "@/components/admin-ui";
import {
  fetchAdminOrders,
  markOrderPaid,
  updateOrderStatus,
  type AdminOrder,
} from "@/lib/admin";
import { useToast } from "@/context/ToastContext";
import { formatNGN } from "@/lib/api";

const STATUSES: AdminOrder["status"][] = [
 "pending",
 "confirmed",
 "shipped",
 "delivered",
 "cancelled",
];

export default function AdminOrdersPage() {
 const [orders, setOrders] = useState<AdminOrder[]>([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState("");
 const [openId, setOpenId] = useState<string | null>(null);
 const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);
 const toast = useToast();

 const load = () => {
 setLoading(true);
 void fetchAdminOrders()
 .then(setOrders)
 .catch((err: Error) => setError(err.message))
 .finally(() => setLoading(false));
 };

 useEffect(load, []);

 async function changeStatus(order: AdminOrder, status: AdminOrder["status"]) {
 try {
 await updateOrderStatus(order.id, status);
 setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)));
 } catch (err) {
 setError(err instanceof Error ? err.message : "Could not update order.");
 }
 }

 // Bank transfer / pay on delivery: the money arrived, so record it.
 // The buyer is told their payment is confirmed. Online orders never
 // come through here — only a provider verification marks those paid.
 async function markPaid(order: AdminOrder) {
 setMarkingPaidId(order.id);
 try {
 const paid = await markOrderPaid(order.id);
 setOrders((prev) => prev.map((o) => (o.id === order.id ? paid : o)));
 toast.success(`Order ${order.id} marked as paid — the buyer was notified.`);
 } catch (err) {
 const message = err instanceof Error ? err.message : "Could not mark as paid.";
 setError(message);
 toast.error(message);
 } finally {
 setMarkingPaidId(null);
 }
 }

 return (
 <AdminShell>
 <AdminPageHeader
 title="Orders"
 subtitle="Every order from checkout — change the status as it moves from pending to delivered."
 />
 {error && (
 <p className="mb-4 mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
 {error}
 </p>
 )}
 {loading ? (
 <p className="mt-6 text-slate">Loading orders…</p>
 ) : orders.length === 0 ? (
 <p className="mt-6 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
 No orders yet — orders placed at checkout will appear here.
 </p>
 ) : (
 <div className="mt-6 space-y-4">
 {orders.map((o) => (
 <article key={o.id} className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div>
 <p className="font-extrabold">{o.id}</p>
 <p className="text-sm text-slate">
 {o.customer.name} · {o.customer.phone} ·{" "}
 {new Date(o.createdAt).toLocaleString("en-NG")}
 </p>
 </div>
 <div className="flex items-center gap-3">
 <span className="font-extrabold">{formatNGN(o.total)}</span>
 {o.paymentStatus === "paid" ? (
 <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
 Paid
 </span>
 ) : (
 <span className="inline-block rounded-full bg-mist px-3 py-1 text-xs font-bold text-slate ring-1 ring-line">
 Unpaid
 </span>
 )}
 <OrderStatusPill status={o.status} />
 </div>
 </div>

 <button
 type="button"
 onClick={() => setOpenId(openId === o.id ? null : o.id)}
 className="mt-3 text-sm font-semibold text-ink hover:underline"
 >
 {openId === o.id ? "Hide details" : "View details"}
 </button>

 {openId === o.id && (
 <div className="mt-3 rounded-xl bg-mist p-4 text-sm leading-6">
 <p>
 <strong>Address:</strong> {o.customer.address}
 </p>
 {o.customer.email && (
 <p>
 <strong>Email:</strong> {o.customer.email}
 </p>
 )}
 <p>
 <strong>Payment:</strong> {o.paymentMethod}
 {o.paymentReference ? ` · Ref ${o.paymentReference}` : ""} ·{" "}
 {o.paymentStatus === "paid" ? "Paid" : "Unpaid"}
 </p>
 {o.transferClaimedAt && (
 <p className="mt-1 rounded-lg bg-amber-50 px-3 py-2 font-semibold text-amber-800">
 The buyer says they transferred {formatNGN(o.total)} on{" "}
 {new Date(o.transferClaimedAt).toLocaleString("en-NG")}
 {o.transferReference ? ` (ref: ${o.transferReference})` : ""} — check
 the bank account, then mark the order paid below.
 </p>
 )}
 <ul className="mt-2 space-y-1">
 {o.items.map((item) => (
 <li key={item.id}>
 {item.name} × {item.qty} — {formatNGN(item.price * item.qty)}
 </li>
 ))}
 </ul>
 </div>
 )}

 <label className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold">
 Update status
 <select
 value={o.status}
 onChange={(e) => void changeStatus(o, e.target.value as AdminOrder["status"])}
 className="rounded-lg border border-line bg-surface px-3 py-2 outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
 >
 {STATUSES.map((s) => (
 <option key={s} value={s}>
 {s}
 </option>
 ))}
 </select>
 <span className="font-normal text-slate">
 pending, confirmed, shipped, delivered (or cancelled)
 </span>
 </label>

 {o.paymentStatus !== "paid" && o.status !== "cancelled" && (
 <div className="mt-3">
 <button
 type="button"
 disabled={markingPaidId === o.id}
 onClick={() => void markPaid(o)}
 className="rounded-full bg-green-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
 >
 {markingPaidId === o.id ? "Marking paid…" : "Mark as paid"}
 </button>
 <p className="mt-1 text-xs text-slate">
 For bank transfer and pay on delivery, once the money has arrived.
 </p>
 </div>
 )}
 </article>
 ))}
 </div>
 )}
 </AdminShell>
 );
}
