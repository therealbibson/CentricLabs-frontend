"use client";

import { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/admin-ui";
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

export default function AdminCustomersPage() {
 const [customers, setCustomers] = useState<Customer[]>([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState("");
 const [busyId, setBusyId] = useState<string | null>(null);
 const [query, setQuery] = useState("");
 const [sort, setSort] = useState("default");
 const [roleFilter, setRoleFilter] = useState("all");
 const [verifiedFilter, setVerifiedFilter] = useState("all");
 const toast = useToast();
 // Only a super admin can change anyone's role — the buttons below
 // are rendered for super admins only. The server enforces this
 // regardless (a plain admin gets a 403); hiding the buttons is
 // cosmetic, so a plain admin never sees an action they cannot use.
 const { customer: me } = useAuth();
 const isSuperAdmin = me?.role === "super_admin";

 useEffect(() => {
 void fetchAdminCustomers()
 .then(setCustomers)
 .catch((err: Error) => setError(err.message))
 .finally(() => setLoading(false));
 }, []);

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
 const list = customers.filter((c) => {
 if (
 q !== "" &&
 !c.name.toLowerCase().includes(q) &&
 !(c.email ?? "").toLowerCase().includes(q)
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
 switch (sort) {
 case "name-asc":
 return [...list].sort((a, b) => a.name.localeCompare(b.name));
 case "name-desc":
 return [...list].sort((a, b) => b.name.localeCompare(a.name));
 case "email-asc":
 return [...list].sort((a, b) =>
 (a.email ?? "").localeCompare(b.email ?? ""),
 );
 case "joined-desc":
 return [...list].sort((a, b) =>
 (b.createdAt ?? b.lastSeen).localeCompare(a.createdAt ?? a.lastSeen),
 );
 case "joined-asc":
 return [...list].sort((a, b) =>
 (a.createdAt ?? a.lastSeen).localeCompare(b.createdAt ?? b.lastSeen),
 );
 case "spent-desc":
 return [...list].sort((a, b) => b.totalSpent - a.totalSpent);
 case "spent-asc":
 return [...list].sort((a, b) => a.totalSpent - b.totalSpent);
 default:
 return list;
 }
 }, [customers, query, sort, roleFilter, verifiedFilter]);

 return (
 <AdminShell>
 <AdminPageHeader
 title="Customers"
 subtitle="Registered accounts first, then guests derived from orders and quote requests. Guests are grouped by phone number; a guest order or quote that matches a registered account folds into that account. Only a super admin can change anyone's role — super admins manage admins here, plain admins can only look."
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
 <div className="mt-6 flex flex-wrap gap-3">
 <label className="min-w-0 flex-1 basis-56 text-sm font-semibold">
 Search
 <input
 type="search"
 value={query}
 onChange={(e) => setQuery(e.target.value)}
 placeholder="Search name or email…"
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10"
 />
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Sort by
 <select
 value={sort}
 onChange={(e) => setSort(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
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
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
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
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
 >
 <option value="all">All</option>
 <option value="verified">Verified</option>
 <option value="unverified">Not verified</option>
 </select>
 </label>
 </div>
 {visible.length === 0 ? (
 <p className="mt-4 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
 No customers match those filters — try a different search or filter.
 </p>
 ) : (
 <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm">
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
 <th className="px-4 py-3 font-semibold">Admin</th>
 </tr>
 </thead>
 <tbody>
 {visible.map((c) => (
 <tr key={`${c.registered ? "reg" : "guest"}-${c.phone || c.email || c.name}`} className="border-b border-line last:border-0">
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
 <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white">
 Super admin
 </span>
 ) : c.role === "admin" ? (
 <span className="rounded-full bg-copper/10 px-2.5 py-1 text-[11px] font-bold text-copper">
 Admin
 </span>
 ) : (
 <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold text-slate ring-1 ring-line">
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
 <span className="inline-block rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-bold text-green-800">
 Verified
 </span>
 ) : (
 <span className="inline-block rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
 Not verified
 </span>
 )
 ) : (
 "—"
 )}
 </td>
 <td className="px-4 py-3">
 {c.registered && c.id && isSuperAdmin ? (
 <span className="flex flex-wrap gap-2">
 {c.role !== "super_admin" && (
 <button
 type="button"
 disabled={busyId === c.id}
 onClick={() =>
 void changeRole(
 c,
 c.role === "admin" ? "super_admin" : "admin",
 )
 }
 className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-ink/90 disabled:opacity-50"
 >
 {busyId === c.id
 ? "Working…"
 : c.role === "admin"
 ? "Make super admin"
 : "Make admin"}
 </button>
 )}
 {c.role === "customer" && (
 <button
 type="button"
 disabled={busyId === c.id}
 onClick={() => void changeRole(c, "super_admin")}
 className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-ink disabled:opacity-50"
 >
 {busyId === c.id ? "Working…" : "Make super admin"}
 </button>
 )}
 {c.role !== "customer" && (
 <button
 type="button"
 disabled={busyId === c.id}
 onClick={() => void changeRole(c, "customer")}
 className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-ink disabled:opacity-50"
 >
 {busyId === c.id ? "Working…" : "Remove admin"}
 </button>
 )}
 </span>
 ) : (
 "—"
 )}
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 )}
 </>
 )}
 </AdminShell>
 );
}
