"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { fetchMyOrders, type CustomerOrder } from "@/lib/auth";
import { formatNGN } from "@/lib/api";

export default function AccountPage() {
  const { customer, isLoggedIn, loading, logout } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !isLoggedIn) {
      router.replace("/auth/login");
    }
  }, [loading, isLoggedIn, router]);

  useEffect(() => {
    if (!isLoggedIn) return;
    void fetchMyOrders()
      .then(setOrders)
      .catch((err: Error) => setError(err.message))
      .finally(() => setOrdersLoading(false));
  }, [isLoggedIn]);

  if (loading || !isLoggedIn || !customer) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <p className="text-slate">Loading your account…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        My account
      </h1>

      <div className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <p className="font-display text-xl font-extrabold">{customer.name}</p>
        <p className="mt-1 text-sm text-slate">{customer.email}</p>
        {customer.phone && (
          <p className="mt-1 text-sm text-slate">{customer.phone}</p>
        )}
        <p className="mt-1 text-xs text-slate">
          Member since{" "}
          {new Date(customer.createdAt).toLocaleDateString("en-NG", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            router.push("/");
          }}
          className="mt-4 rounded-full border border-line px-5 py-2.5 text-sm font-semibold transition hover:border-ink"
        >
          Sign out
        </button>
      </div>

      <h2 className="mt-10 font-display text-2xl font-extrabold">
        My orders
      </h2>
      {error && (
        <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      {ordersLoading ? (
        <p className="mt-4 text-slate">Loading your orders…</p>
      ) : orders.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
          <p>You have no orders yet.</p>
          <Link
            href="/shop"
            className="mt-3 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink/90"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {orders.map((o) => (
            <li
              key={o.id}
              className="rounded-2xl border border-line bg-surface p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-sm font-semibold">{o.id}</p>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    o.paymentStatus === "paid"
                      ? "bg-green-100 text-green-800"
                      : "bg-mist text-slate"
                  }`}
                >
                  {o.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate">
                {new Date(o.createdAt).toLocaleString("en-NG")} ·{" "}
                <span className="font-semibold capitalize text-ink">
                  {o.status}
                </span>{" "}
                · {o.paymentMethod}
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                {o.items.map((it) => (
                  <li key={it.id} className="flex justify-between gap-3">
                    <span>
                      {it.name} × {it.qty}
                    </span>
                    <span className="font-semibold">
                      {formatNGN(it.price * it.qty)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex justify-between border-t border-line pt-3 text-sm">
                <span className="font-bold">Total</span>
                <span className="font-display font-extrabold">
                  {formatNGN(o.total)}
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
