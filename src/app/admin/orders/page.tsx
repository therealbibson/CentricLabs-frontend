"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader, OrderStatusPill } from "@/components/admin-ui";
import FilterSheet from "@/components/FilterSheet";
import {
  fetchAdminOrders,
  markOrderPaid,
  deleteAdminOrder,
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
 const [refreshing, setRefreshing] = useState(false);
 const [error, setError] = useState("");
 const [openId, setOpenId] = useState<string | null>(null);
 const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);
 const [deletingId, setDeletingId] = useState<string | null>(null);
 const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
 const [query, setQuery] = useState("");
 const [sort, setSort] = useState("date-desc");
 const [statusFilter, setStatusFilter] = useState("all");
 const [paymentFilter, setPaymentFilter] = useState("all");
 const [methodFilter, setMethodFilter] = useState("all");
 const toast = useToast();

 // Orders that arrived after this page first loaded — the "New"
 // indicator. seenIds is everything on screen at first load; any id
 // that shows up later is new, and stays marked until the admin taps
 // "Mark all seen" or reloads the page.
 const seenIds = useRef(new Set<string>());
 const loadedRef = useRef(false);
 const [newIds, setNewIds] = useState<Set<string>>(new Set());
 const newCount = newIds.size;

 // Background refresh — the list is loaded once on mount, so an order
 // placed while this page sits open never appears until the data is
 // fetched again. Refreshing keeps the list on screen (no loading
 // flash) and runs every minute, plus whenever the tab comes back
 // into view. Same cadence as the notification bell.
 const refresh = useCallback(() => {
 setRefreshing(true);
 void fetchAdminOrders()
 .then((fresh) => {
 setOrders(fresh);
 // Only mark arrivals once the first load has captured the
 // baseline — otherwise the first poll would mark everything new.
 if (loadedRef.current) {
 setNewIds((prev) => {
 const next = new Set(prev);
 for (const o of fresh) {
 if (!seenIds.current.has(o.id)) next.add(o.id);
 }
 return next;
 });
 }
 })
 .catch((err: Error) => setError(err.message))
 .finally(() => setRefreshing(false));
 }, []);

 useEffect(() => {
 void fetchAdminOrders()
 .then((fresh) => {
 setOrders(fresh);
 seenIds.current = new Set(fresh.map((o) => o.id));
 loadedRef.current = true;
 })
 .catch((err: Error) => setError(err.message))
 .finally(() => setLoading(false));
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

 // Delete an order outright — test orders that never happened. The
 // record is gone for good, its stock comes back, and no buyer email
 // goes out. Two taps: arm, then confirm.
 async function removeOrder(order: AdminOrder) {
 setDeletingId(order.id);
 try {
 await deleteAdminOrder(order.id);
 setOrders((prev) => prev.filter((o) => o.id !== order.id));
 setNewIds((prev) => {
 const next = new Set(prev);
 next.delete(order.id);
 return next;
 });
 setConfirmDeleteId(null);
 toast.success(`Order ${order.id} deleted — stock restored.`);
 } catch (err) {
 const message =
 err instanceof Error ? err.message : "Could not delete order.";
 setError(message);
 toast.error(message);
 } finally {
 setDeletingId(null);
 }
 }

 // Search + sort + filter, all client-side on the loaded list.
 const methods = useMemo(
 () => Array.from(new Set(orders.map((o) => o.paymentMethod))).sort(),
 [orders],
 );
 const visible = useMemo(() => {
 const q = query.trim().toLowerCase();
 const list = orders.filter((o) => {
 if (
 q !== "" &&
 !o.id.toLowerCase().includes(q) &&
 !o.customer.name.toLowerCase().includes(q) &&
 !o.customer.phone.toLowerCase().includes(q) &&
 !(o.customer.email ?? "").toLowerCase().includes(q)
 ) {
 return false;
 }
 if (statusFilter !== "all" && o.status !== statusFilter) return false;
 if (paymentFilter !== "all" && o.paymentStatus !== paymentFilter) {
 return false;
 }
 if (methodFilter !== "all" && o.paymentMethod !== methodFilter) {
 return false;
 }
 return true;
 });
 switch (sort) {
 case "date-asc":
 return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
 case "total-desc":
 return [...list].sort((a, b) => b.total - a.total);
 case "total-asc":
 return [...list].sort((a, b) => a.total - b.total);
 default:
 return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
 }
 }, [orders, query, sort, statusFilter, paymentFilter, methodFilter]);

 // How many sort/filter controls are off their default — shown as a
 // badge on the mobile Filters button.
 const activeFilterCount =
 (sort !== "date-desc" ? 1 : 0) +
 (statusFilter !== "all" ? 1 : 0) +
 (paymentFilter !== "all" ? 1 : 0) +
 (methodFilter !== "all" ? 1 : 0);
 const clearFilters = () => {
 setSort("date-desc");
 setStatusFilter("all");
 setPaymentFilter("all");
 setMethodFilter("all");
 };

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
 <>
 <div className="mt-6 flex flex-col gap-3 md:flex-row md:flex-wrap">
 <label className="w-full text-sm font-semibold md:min-w-0 md:flex-1 md:basis-56">
 Search
 <input
 type="search"
 value={query}
 onChange={(e) => setQuery(e.target.value)}
 placeholder="Search order, name, phone or email…"
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-sm font-normal outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 />
 </label>
 <FilterSheet
 activeCount={activeFilterCount}
 resultCount={visible.length}
 resultNoun="orders"
 onClear={clearFilters}
 >
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Sort by
 <select
 value={sort}
 onChange={(e) => setSort(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="date-desc">Date · newest</option>
 <option value="date-asc">Date · oldest</option>
 <option value="total-desc">Total · high to low</option>
 <option value="total-asc">Total · low to high</option>
 </select>
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Status
 <select
 value={statusFilter}
 onChange={(e) => setStatusFilter(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="all">All statuses</option>
 {STATUSES.map((s) => (
 <option key={s} value={s}>
 {s}
 </option>
 ))}
 </select>
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Payment
 <select
 value={paymentFilter}
 onChange={(e) => setPaymentFilter(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="all">Paid &amp; unpaid</option>
 <option value="paid">Paid</option>
 <option value="unpaid">Unpaid</option>
 </select>
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Method
 <select
 value={methodFilter}
 onChange={(e) => setMethodFilter(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="all">All methods</option>
 {methods.map((m) => (
 <option key={m} value={m}>
 {m}
 </option>
 ))}
 </select>
 </label>
 </FilterSheet>
 <button
 type="button"
 onClick={refresh}
 disabled={loading || refreshing}
 className="shrink-0 self-end rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold transition hover:border-ink disabled:opacity-50 md:py-2"
 >
 {refreshing ? "Refreshing…" : "Refresh"}
 </button>
 </div>
 {newCount > 0 && (
 <p className="mt-4 rounded-xl bg-copper/10 px-4 py-3 text-sm font-semibold text-copper">
 {newCount} new {newCount === 1 ? "order" : "orders"} since you opened
 this page ·{" "}
 <button
 type="button"
 onClick={() => setNewIds(new Set())}
 className="underline"
 >
 Mark all seen
 </button>
 </p>
 )}
 {visible.length === 0 ? (
 <p className="mt-4 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
 No orders match those filters — try a different search or filter.
 </p>
 ) : (
 <div className="mt-4 space-y-4">
 {visible.map((o) => (
 <article key={o.id} className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div>
 <p className="font-extrabold">
 {o.id}{" "}
 {newIds.has(o.id) && (
 <span className="ml-1 inline-block rounded-full bg-copper/10 px-2 py-0.5 text-[11px] font-bold text-copper">
 New
 </span>
 )}
 </p>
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
 {o.paymentMethod === "Bank transfer" &&
 o.paymentStatus !== "paid" &&
 o.status !== "cancelled" &&
 !o.transferClaimedAt && (
 <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
 Awaiting transfer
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

 <div className="mt-3">
 {confirmDeleteId === o.id ? (
 <span className="flex flex-wrap items-center gap-2 text-sm">
 <span className="font-semibold text-red-700">
 Delete this order for good?
 </span>
 <button
 type="button"
 disabled={deletingId === o.id}
 onClick={() => void removeOrder(o)}
 className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
 >
 {deletingId === o.id ? "Deleting…" : "Yes, delete"}
 </button>
 <button
 type="button"
 onClick={() => setConfirmDeleteId(null)}
 className="rounded-full border border-line px-4 py-2 text-sm font-semibold transition hover:border-ink"
 >
 Keep it
 </button>
 </span>
 ) : (
 <button
 type="button"
 onClick={() => setConfirmDeleteId(o.id)}
 className="text-sm font-semibold text-red-700 transition hover:underline"
 >
 Delete order
 </button>
 )}
 </div>
 </article>
 ))}
 </div>
 )}
 </>
 )}
 </AdminShell>
 );
}
