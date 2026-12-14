"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader, QuoteStatusPill } from "@/components/admin-ui";
import FilterSheet from "@/components/FilterSheet";
import { fetchAdminQuotes, updateQuoteStatus, type AdminQuote } from "@/lib/admin";

const QUOTE_STATUSES: AdminQuote["status"][] = ["new", "contacted", "done"];

export default function AdminQuotesPage() {
 const [quotes, setQuotes] = useState<AdminQuote[]>([]);
 const [loading, setLoading] = useState(true);
 const [refreshing, setRefreshing] = useState(false);
 const [error, setError] = useState("");
 const [query, setQuery] = useState("");
 const [sort, setSort] = useState("date-desc");
 const [statusFilter, setStatusFilter] = useState("all");

 // Background refresh — the list loads once on mount, so a quote
 // that arrives while this page sits open never appears until the
 // data is fetched again. Same cadence as the notification bell and
 // the Orders page: every minute, plus whenever the tab comes back
 // into view.
 const refresh = useCallback(() => {
 setRefreshing(true);
 void fetchAdminQuotes()
 .then(setQuotes)
 .catch((err: Error) => setError(err.message))
 .finally(() => setRefreshing(false));
 }, []);

 useEffect(() => {
 void fetchAdminQuotes()
 .then(setQuotes)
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

 async function changeStatus(quote: AdminQuote, status: AdminQuote["status"]) {
 try {
 await updateQuoteStatus(quote.id, status);
 setQuotes((prev) => prev.map((q) => (q.id === quote.id ? { ...q, status } : q)));
 } catch (err) {
 setError(err instanceof Error ? err.message : "Could not update quote.");
 }
 }

 // Search + sort + filter, all client-side on the loaded list. The
 // status filter is the one that matters day to day — the dashboard
 // counts open quotes, and this is where they are found without
 // scanning past the done ones.
 const visible = useMemo(() => {
 const q = query.trim().toLowerCase();
 const list = quotes.filter((quote) => {
 if (
 q !== "" &&
 !quote.id.toLowerCase().includes(q) &&
 !quote.name.toLowerCase().includes(q) &&
 !quote.phone.toLowerCase().includes(q) &&
 !(quote.email ?? "").toLowerCase().includes(q) &&
 !quote.serviceId.toLowerCase().includes(q) &&
 !quote.details.toLowerCase().includes(q)
 ) {
 return false;
 }
 if (statusFilter !== "all" && quote.status !== statusFilter) return false;
 return true;
 });
 switch (sort) {
 case "date-asc":
 return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
 default:
 return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
 }
 }, [quotes, query, sort, statusFilter]);

 // How many sort/filter controls are off their default — shown as a
 // badge on the mobile Filters button.
 const activeFilterCount =
 (sort !== "date-desc" ? 1 : 0) + (statusFilter !== "all" ? 1 : 0);
 const clearFilters = () => {
 setSort("date-desc");
 setStatusFilter("all");
 };

 return (
 <AdminShell>
 <AdminPageHeader
 title="Quote requests"
 subtitle="Service quote requests from the Services page — mark them contacted, then done."
 />
 {error && (
 <p className="mb-4 mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
 {error}
 </p>
 )}
 {loading ? (
 <p className="mt-6 text-slate">Loading quote requests…</p>
 ) : quotes.length === 0 ? (
 <p className="mt-6 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
 No quote requests yet — requests from the Services page will appear
 here.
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
 placeholder="Search name, phone, email or service…"
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 />
 </label>
 <FilterSheet
 activeCount={activeFilterCount}
 resultCount={visible.length}
 resultNoun="quotes"
 onClear={clearFilters}
 >
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Sort by
 <select
 value={sort}
 onChange={(e) => setSort(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="date-desc">Date · newest</option>
 <option value="date-asc">Date · oldest</option>
 </select>
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Status
 <select
 value={statusFilter}
 onChange={(e) => setStatusFilter(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="all">All statuses</option>
 {QUOTE_STATUSES.map((s) => (
 <option key={s} value={s}>
 {s}
 </option>
 ))}
 </select>
 </label>
 </FilterSheet>
 <button
 type="button"
 onClick={refresh}
 disabled={loading || refreshing}
 className="min-h-11 w-full shrink-0 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold transition hover:border-ink disabled:opacity-50 md:w-auto md:self-end md:py-2"
 >
 {refreshing ? "Refreshing…" : "Refresh"}
 </button>
 </div>
 {visible.length === 0 ? (
 <p className="mt-4 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
 No quote requests match those filters — try a different search or filter.
 </p>
 ) : (
 <div className="mt-4 space-y-4">
 {visible.map((q) => (
 <article key={q.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="min-w-0">
 <p className="break-all font-extrabold">{q.id}</p>
 <p className="break-words text-sm leading-6 text-slate">
 {q.name} · {q.phone}
 {q.email ? ` · ${q.email}` : ""} ·{" "}
 {new Date(q.createdAt).toLocaleString("en-NG")}
 </p>
 </div>
 <QuoteStatusPill status={q.status} />
 </div>
 <p className="mt-3 text-sm leading-6">
 <strong>Service:</strong> {q.serviceId}
 </p>
 <p className="mt-1 break-words text-sm leading-6 text-slate">{q.details}</p>
 <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap">
 <button
 type="button"
 onClick={() => void changeStatus(q, "contacted")}
 disabled={q.status !== "new"}
 className="min-h-11 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink/90 disabled:opacity-40"
 >
 Mark as contacted
 </button>
 <button
 type="button"
 onClick={() => void changeStatus(q, "done")}
 disabled={q.status === "done"}
 className="min-h-11 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold transition hover:border-ink disabled:opacity-40"
 >
 Mark as done
 </button>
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
