"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/admin-ui";
import { fetchAdminCustomers, type Customer } from "@/lib/admin";
import { formatNGN } from "@/lib/api";

export default function AdminCustomersPage() {
 const [customers, setCustomers] = useState<Customer[]>([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState("");

 useEffect(() => {
 void fetchAdminCustomers()
 .then(setCustomers)
 .catch((err: Error) => setError(err.message))
 .finally(() => setLoading(false));
 }, []);

 return (
 <AdminShell>
 <AdminPageHeader
 title="Customers"
 subtitle="Registered accounts first, then guests derived from orders and quote requests. Guests are grouped by phone number; a guest order or quote that matches a registered account folds into that account."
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
 <table className="w-full min-w-[640px] text-left text-sm">
 <thead>
 <tr className="border-b border-line bg-mist text-xs text-slate">
 <th className="px-4 py-3 font-semibold">Customer</th>
 <th className="px-4 py-3 font-semibold">Phone</th>
 <th className="px-4 py-3 font-semibold">Orders</th>
 <th className="px-4 py-3 font-semibold">Total spent</th>
 <th className="px-4 py-3 font-semibold">Quotes</th>
 <th className="px-4 py-3 font-semibold">Last seen</th>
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
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 )}
 </AdminShell>
 );
}
