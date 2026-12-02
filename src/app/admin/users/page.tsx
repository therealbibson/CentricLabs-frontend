"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/admin-ui";
import {
 fetchAdminCustomers,
 makeAdmin,
 removeAdmin,
 type Customer,
} from "@/lib/admin";
import { useToast } from "@/context/ToastContext";
import { formatNGN } from "@/lib/api";

export default function AdminCustomersPage() {
 const [customers, setCustomers] = useState<Customer[]>([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState("");
 const [busyId, setBusyId] = useState<string | null>(null);
 const toast = useToast();

 useEffect(() => {
 void fetchAdminCustomers()
 .then(setCustomers)
 .catch((err: Error) => setError(err.message))
 .finally(() => setLoading(false));
 }, []);

 async function toggleAdmin(c: Customer, make: boolean) {
 if (!c.id) return;
 setBusyId(c.id);
 setError("");
 try {
 const updated = make
 ? await makeAdmin(c.id)
 : await removeAdmin(c.id);
 setCustomers((prev) =>
 prev.map((row) =>
 row.id === c.id
 ? { ...row, role: (updated.role ?? "customer") as Customer["role"] }
 : row,
 ),
 );
 toast.success(
 make
 ? `${c.name} is now an admin.`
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

 return (
 <AdminShell>
 <AdminPageHeader
 title="Customers"
 subtitle="Registered accounts first, then guests derived from orders and quote requests. Guests are grouped by phone number; a guest order or quote that matches a registered account folds into that account. Make a registered customer an admin here — they sign in normally and /admin opens for them."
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
 <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm">
 <table className="w-full min-w-[760px] text-left text-sm">
 <thead>
 <tr className="border-b border-line bg-mist text-xs text-slate">
 <th className="px-4 py-3 font-semibold">Customer</th>
 <th className="px-4 py-3 font-semibold">Phone</th>
 <th className="px-4 py-3 font-semibold">Orders</th>
 <th className="px-4 py-3 font-semibold">Total spent</th>
 <th className="px-4 py-3 font-semibold">Quotes</th>
 <th className="px-4 py-3 font-semibold">Last seen</th>
 <th className="px-4 py-3 font-semibold">Role</th>
 <th className="px-4 py-3 font-semibold">Admin</th>
 </tr>
 </thead>
 <tbody>
 {customers.map((c) => (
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
 c.role === "admin" ? (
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
 {c.registered && c.id ? (
 c.role === "admin" ? (
 <button
 type="button"
 disabled={busyId === c.id}
 onClick={() => void toggleAdmin(c, false)}
 className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-ink disabled:opacity-50"
 >
 {busyId === c.id ? "Working…" : "Remove admin"}
 </button>
 ) : (
 <button
 type="button"
 disabled={busyId === c.id}
 onClick={() => void toggleAdmin(c, true)}
 className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-ink/90 disabled:opacity-50"
 >
 {busyId === c.id ? "Working…" : "Make admin"}
 </button>
 )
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
 </AdminShell>
 );
}
