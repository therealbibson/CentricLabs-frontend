"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/admin-ui";
import FilterSheet from "@/components/FilterSheet";
import {
 fetchAdminCustomers,
 makeAdmin,
 makeSuperAdmin,
 removeAdmin,
 type Customer,
} from "@/lib/admin";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { formatNGN } from "@/lib/api";

// Same phone normalisation as the backend (components/admin.js):
// spaces/dashes stripped, a leading 234 country code becomes 0.
function normalizePhone(phone?: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("234") && digits.length > 10)
    return "0" + digits.slice(3);
  return digits;
}

// One stable identity per row: registered id first, then email, then
// phone. Used both to dedupe the list and as the React row key, so a
// registered account and a guest sharing a phone never collide.
function rowKey(c: Customer): string {
  if (c.registered && c.id) return `reg-${c.id}`;
  if (c.email) return `guest-email-${c.email.toLowerCase()}`;
  const phone = normalizePhone(c.phone);
  if (phone) return `guest-phone-${phone}`;
  return `guest-${c.name}`;
}

export default function AdminCustomersPage() {
 const [customers, setCustomers] = useState<Customer[]>([]);
 const [loading, setLoading] = useState(true);
 const [refreshing, setRefreshing] = useState(false);
 const [error, setError] = useState("");
 const [busyId, setBusyId] = useState<string | null>(null);
 const [query, setQuery] = useState("");
 const [sort, setSort] = useState("default");
 const [roleFilter, setRoleFilter] = useState("all");
 const [verifiedFilter, setVerifiedFilter] = useState("all");
 const toast = useToast();
 // Only a super admin can change anyone's role — the role dropdown
 // below is rendered for super admins only. The server enforces this
 // regardless (a plain admin gets a 403); hiding the control is
 // cosmetic, so a plain admin never sees an action they cannot use.
 const { customer: me } = useAuth();
 const isSuperAdmin = me?.role === "super_admin";

 // Background refresh — the list is loaded once on mount, so a guest
 // who orders while this page sits open never appears until the data
 // is fetched again. Refreshing keeps the list on screen (no loading
 // flash) and runs again whenever the tab comes back into view.
 const refresh = useCallback(() => {
 setRefreshing(true);
 void fetchAdminCustomers()
 .then(setCustomers)
 .catch((err: Error) => setError(err.message))
 .finally(() => setRefreshing(false));
 }, []);

 useEffect(() => {
 void fetchAdminCustomers()
 .then(setCustomers)
 .catch((err: Error) => setError(err.message))
 .finally(() => setLoading(false));
 const onFocus = () => refresh();
 const onVisible = () => {
 if (!document.hidden) refresh();
 };
 window.addEventListener("focus", onFocus);
 document.addEventListener("visibilitychange", onVisible);
 return () => {
 window.removeEventListener("focus", onFocus);
 document.removeEventListener("visibilitychange", onVisible);
 };
 }, [refresh]);

 async function changeRole(
 c: Customer,
 role: "admin" | "super_admin" | "customer",
 ) {
 if (!c.id) return;
 setBusyId(c.id);
 setError("");
 try {
 const updated =
 role === "admin"
 ? await makeAdmin(c.id)
 : role === "super_admin"
 ? await makeSuperAdmin(c.id)
 : await removeAdmin(c.id);
 setCustomers((prev) =>
 prev.map((row) =>
 row.id === c.id
 ? { ...row, role: (updated.role ?? "customer") as Customer["role"] }
 : row,
 ),
 );
 toast.success(
 role === "admin"
 ? `${c.name} is now an admin.`
 : role === "super_admin"
 ? `${c.name} is now a super admin.`
 : `${c.name} is no longer an admin.`,
 );
 } catch (err) {
 const message =
 err instanceof Error ? err.message : "Could not change the role.";
 setError(message);
 toast.error(message);
 } finally {
 setBusyId(null);
 }
 }

 // Search + sort + filter, all client-side on the loaded list. The
 // verified filter only applies to registered accounts — guests have
 // no account to verify, so they show under "All" only.
 const visible = useMemo(() => {
 const q = query.trim().toLowerCase();
 const qDigits = q.replace(/[^0-9]/g, "");
 const list = customers.filter((c) => {
 if (
 q !== "" &&
 !c.name.toLowerCase().includes(q) &&
 !(c.email ?? "").toLowerCase().includes(q) &&
 // Phone numbers are digits — a search for "0803" should find the
 // guest even when their name and email do not contain it.
 !(qDigits && (c.phone ?? "").replace(/[^0-9]/g, "").includes(qDigits))
 ) {
 return false;
 }
 if (roleFilter !== "all") {
 if (!c.registered || c.role !== roleFilter) return false;
 }
 if (verifiedFilter === "verified") {
 if (!c.registered || c.emailVerified !== true) return false;
 }
 if (verifiedFilter === "unverified") {
 if (!c.registered || c.emailVerified !== false) return false;
 }
 return true;
 });
 // Safety net: drop any duplicate rows (same account, or same guest
 // email/phone) so a person never shows twice even if the backend
 // ever returns one again.
 const seen = new Set<string>();
 const deduped = list.filter((c) => {
 const key = rowKey(c);
 if (seen.has(key)) return false;
 seen.add(key);
 return true;
 });
 switch (sort) {
 case "name-asc":
 return [...deduped].sort((a, b) => a.name.localeCompare(b.name));
 case "name-desc":
 return [...deduped].sort((a, b) => b.name.localeCompare(a.name));
 case "email-asc":
 return [...deduped].sort((a, b) =>
 (a.email ?? "").localeCompare(b.email ?? ""),
 );
 case "joined-desc":
 return [...deduped].sort((a, b) =>
 (b.createdAt ?? b.lastSeen).localeCompare(a.createdAt ?? a.lastSeen),
 );
 case "joined-asc":
 return [...deduped].sort((a, b) =>
 (a.createdAt ?? a.lastSeen).localeCompare(b.createdAt ?? b.lastSeen),
 );
 case "spent-desc":
 return [...deduped].sort((a, b) => b.totalSpent - a.totalSpent);
 case "spent-asc":
 return [...deduped].sort((a, b) => a.totalSpent - b.totalSpent);
 default:
 return deduped;
 }
 }, [customers, query, sort, roleFilter, verifiedFilter]);

 // How many sort/filter controls are off their default — shown as a
 // badge on the mobile Filters button.
 const activeFilterCount =
 (sort !== "default" ? 1 : 0) +
 (roleFilter !== "all" ? 1 : 0) +
 (verifiedFilter !== "all" ? 1 : 0);
 const clearFilters = () => {
 setSort("default");
 setRoleFilter("all");
 setVerifiedFilter("all");
 };

 return (
 <AdminShell>
 <AdminPageHeader
 title="Customers"
 subtitle="Registered accounts first, then guests derived from orders and quote requests. Guests are grouped by phone or email; a guest order or quote that matches a registered account folds into that account. Only a super admin can change anyone's role — super admins manage admins here, plain admins can only look."
 />
 {error && (
 <p className="mt-4 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
 {error}
 </p>
 )}
 {loading ? (
 <p className="mt-4 text-slate">Loading customers…</p>
 ) : customers.length === 0 ? (
 <p className="mt-4 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
 No customers yet — the first order or quote request will create one
 here automatically.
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
 placeholder="Search name, email or phone…"
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 />
 </label>
 <FilterSheet
 activeCount={activeFilterCount}
 resultCount={visible.length}
 resultNoun="customers"
 onClear={clearFilters}
 >
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Sort by
 <select
 value={sort}
 onChange={(e) => setSort(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="default">Default</option>
 <option value="name-asc">Name A–Z</option>
 <option value="name-desc">Name Z–A</option>
 <option value="email-asc">Email A–Z</option>
 <option value="joined-desc">Date joined · newest</option>
 <option value="joined-asc">Date joined · oldest</option>
 <option value="spent-desc">Total spent · high to low</option>
 <option value="spent-asc">Total spent · low to high</option>
 </select>
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Role
 <select
 value={roleFilter}
 onChange={(e) => setRoleFilter(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="all">All roles</option>
 <option value="super_admin">Super admin</option>
 <option value="admin">Admin</option>
 <option value="customer">Customer</option>
 </select>
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Verified
 <select
 value={verifiedFilter}
 onChange={(e) => setVerifiedFilter(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="all">All</option>
 <option value="verified">Verified</option>
 <option value="unverified">Not verified</option>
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
 No customers match those filters — try a different search or filter.
 </p>
 ) : (
 <>
 <div className="mt-4 grid gap-3 md:hidden">
 {visible.map((c) => (
 <article key={rowKey(c)} className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
 <div className="flex items-start justify-between gap-3">
 <div className="min-w-0">
 <h2 className="break-words font-extrabold">{c.name}</h2>
 {c.email && <p className="mt-1 break-all text-sm text-slate">{c.email}</p>}
 <p className="mt-1 text-sm text-slate">{c.phone || "No phone"}</p>
 </div>
 <span className="shrink-0 rounded-full bg-copper/10 px-2 py-1 text-[11px] font-bold text-copper">{c.registered ? "Account" : "Guest"}</span>
 </div>
 <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
 <div className="rounded-xl bg-mist p-3"><dt className="text-[11px] font-semibold text-slate">Orders</dt><dd className="mt-1 font-extrabold">{c.orders}</dd></div>
 <div className="rounded-xl bg-mist p-3"><dt className="text-[11px] font-semibold text-slate">Quotes</dt><dd className="mt-1 font-extrabold">{c.quotes}</dd></div>
 <div className="rounded-xl bg-mist p-3"><dt className="text-[11px] font-semibold text-slate">Spent</dt><dd className="mt-1 break-words text-sm font-extrabold">{formatNGN(c.totalSpent)}</dd></div>
 </dl>
 <p className="mt-3 text-xs text-slate">Last seen {new Date(c.lastSeen).toLocaleString("en-NG")}</p>
 {c.registered && (
 <div className="mt-3 flex flex-wrap gap-2">
 <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold text-slate ring-1 ring-line">{c.role === "super_admin" ? "Super admin" : c.role === "admin" ? "Admin" : "Customer"}</span>
 <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${c.emailVerified ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{c.emailVerified ? "Verified" : "Not verified"}</span>
 </div>
 )}
 {c.registered && c.id && isSuperAdmin && (
 <label className="mt-4 block text-sm font-semibold">Change role
 <select value={c.role ?? "customer"} disabled={busyId === c.id} aria-label={`Change role for ${c.name}`} onChange={(e) => void changeRole(c, e.target.value as "admin" | "super_admin" | "customer")} className="mt-1 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-semibold outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 disabled:opacity-50">
 <option value="customer">Customer</option><option value="admin">Admin</option><option value="super_admin">Super admin</option>
 </select>
 </label>
 )}
 </article>
 ))}
 </div>
 <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm md:block">
 <table className="w-full min-w-[860px] text-left text-sm">
 <thead>
 <tr className="border-b border-line bg-mist text-xs text-slate">
 <th className="px-4 py-3 font-semibold">Customer</th>
 <th className="px-4 py-3 font-semibold">Phone</th>
 <th className="px-4 py-3 font-semibold">Orders</th>
 <th className="px-4 py-3 font-semibold">Total spent</th>
 <th className="px-4 py-3 font-semibold">Quotes</th>
 <th className="px-4 py-3 font-semibold">Last seen</th>
 <th className="px-4 py-3 font-semibold">Role</th>
 <th className="px-4 py-3 font-semibold">Verified</th>
 <th className="px-4 py-3 font-semibold">Change role</th>
 </tr>
 </thead>
 <tbody>
 {visible.map((c) => (
 <tr key={rowKey(c)} className="border-b border-line last:border-0">
 <td className="px-4 py-3">
 <p className="flex items-center gap-2 font-semibold">
 {c.name}
 {c.registered ? (
 <span className="rounded-full bg-copper/10 px-2 py-0.5 text-[11px] font-bold text-copper">
 Account
 </span>
 ) : (
 <span className="rounded-full bg-mist px-2 py-0.5 text-[11px] font-bold text-slate ring-1 ring-line">
 Guest
 </span>
 )}
 </p>
 {c.email && <p className="text-xs text-slate">{c.email}</p>}
 </td>
 <td className="px-4 py-3">{c.phone || "—"}</td>
 <td className="px-4 py-3 font-semibold">{c.orders}</td>
 <td className="px-4 py-3 font-extrabold">{formatNGN(c.totalSpent)}</td>
 <td className="px-4 py-3">{c.quotes}</td>
 <td className="px-4 py-3 text-xs text-slate">
 {new Date(c.lastSeen).toLocaleString("en-NG")}
 </td>
 <td className="px-4 py-3">
 {c.registered ? (
 c.role === "super_admin" ? (
 <span className="whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white">
 Super admin
 </span>
 ) : c.role === "admin" ? (
 <span className="whitespace-nowrap rounded-full bg-copper/10 px-2.5 py-1 text-[11px] font-bold text-copper">
 Admin
 </span>
 ) : (
 <span className="whitespace-nowrap rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold text-slate ring-1 ring-line">
 Customer
 </span>
 )
 ) : (
 "—"
 )}
 </td>
 <td className="px-4 py-3">
 {c.registered ? (
 c.emailVerified ? (
 <span className="inline-block whitespace-nowrap rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-bold text-green-800">
 Verified
 </span>
 ) : (
 <span className="inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
 Not verified
 </span>
 )
 ) : (
 "—"
 )}
 </td>
 <td className="px-4 py-3">
 {c.registered && c.id && isSuperAdmin ? (
 <select
 value={c.role ?? "customer"}
 disabled={busyId === c.id}
 aria-label={`Change role for ${c.name}`}
 onChange={(e) =>
 void changeRole(
 c,
 e.target.value as "admin" | "super_admin" | "customer",
 )
 }
 className="rounded-lg border border-line bg-surface px-2 py-1.5 text-xs font-semibold outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 disabled:opacity-50"
 >
 <option value="customer">Customer</option>
 <option value="admin">Admin</option>
 <option value="super_admin">Super admin</option>
 </select>
 ) : (
 "—"
 )}
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </>
 )}
 </>
 )}
 </AdminShell>
 );
}
