"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { fetchMyOrders, type CustomerOrder } from "@/lib/auth";
import {
  fetchCustomerNotifications,
  markCustomerNotificationRead,
  markAllCustomerNotificationsRead,
  type AppNotification,
} from "@/lib/notifications";
import { formatNGN } from "@/lib/api";

type Tab = "profile" | "orders" | "notifications";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

// My account, in three clearly separate places: Profile (who you are),
// Orders (your order history, on its own), Notifications (order updates
// and payment confirmations). Nothing is stacked into one long page
// any more — each tab is one thing, and the history is easy to find.
export default function AccountPage() {
  const { customer, isLoggedIn, loading, logout } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("profile");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<AppNotification[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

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
    void fetchCustomerNotifications()
      .then(setNotes)
      .catch(() => setNotes([]))
      .finally(() => setNotesLoading(false));
  }, [isLoggedIn]);

  function markRead(note: AppNotification) {
    if (note.read) return;
    void markCustomerNotificationRead(note.id)
      .then(() =>
        setNotes((prev) =>
          prev.map((n) => (n.id === note.id ? { ...n, read: true } : n)),
        ),
      )
      .catch(() => {
        // Read state is cosmetic — a failed mark is ignored silently.
      });
  }

  function markAllRead() {
    if (markingAll) return;
    setMarkingAll(true);
    void markAllCustomerNotificationsRead()
      .then(() =>
        setNotes((prev) => prev.map((n) => ({ ...n, read: true }))),
      )
      .catch(() => {
        // Read state is cosmetic — a failed mark is ignored silently.
      })
      .finally(() => setMarkingAll(false));
  }

  if (loading || !isLoggedIn || !customer) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <p className="text-slate">Loading your account…</p>
      </div>
    );
  }

  const unread = notes.filter((n) => !n.read).length;
  const totalSpent = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + o.total, 0);
  const paidCount = orders.filter((o) => o.paymentStatus === "paid").length;

  const tabs: { id: Tab; label: string; badge?: string }[] = [
    { id: "profile", label: "Profile" },
    { id: "orders", label: "Orders", badge: String(orders.length) },
    {
      id: "notifications",
      label: "Notifications",
      badge: unread > 0 ? `${unread} new` : undefined,
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        My account
      </h1>

      {/* Profile header card — who you are, at a glance. */}
      <div className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <div className="flex flex-wrap items-start gap-4">
          <span
            aria-hidden="true"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-copper/10 font-display text-2xl font-extrabold text-copper ring-1 ring-copper/25"
          >
            {initials(customer.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 font-display text-xl font-extrabold">
              {customer.name}
              {customer.role === "super_admin" ? (
                <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-bold text-white">
                  Super admin
                </span>
              ) : customer.role === "admin" ? (
                <span className="rounded-full bg-copper/10 px-2.5 py-0.5 text-xs font-bold text-copper">
                  Admin
                </span>
              ) : null}
            </p>
            <p className="mt-1 break-words text-sm text-slate">
              {customer.email}
            </p>
            {customer.phone && (
              <p className="mt-0.5 text-sm text-slate">{customer.phone}</p>
            )}
            <p className="mt-0.5 text-xs text-slate">
              Member since{" "}
              {new Date(customer.createdAt).toLocaleDateString("en-NG", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          {(customer.role === "admin" ||
            customer.role === "super_admin") && (
            <Link
              href="/admin"
              className="shrink-0 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink/90"
            >
              Dashboard
            </Link>
          )}
        </div>

        <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-xl bg-mist text-center">
          <div className="px-2 py-3">
            <dt className="text-[11px] font-semibold tracking-wider text-slate">
              ORDERS
            </dt>
            <dd className="mt-0.5 font-display text-xl font-extrabold">
              {orders.length}
            </dd>
          </div>
          <div className="px-2 py-3">
            <dt className="text-[11px] font-semibold tracking-wider text-slate">
              TOTAL SPENT
            </dt>
            <dd className="mt-0.5 font-display text-xl font-extrabold">
              {formatNGN(totalSpent)}
            </dd>
          </div>
          <div className="px-2 py-3">
            <dt className="text-[11px] font-semibold tracking-wider text-slate">
              PAID
            </dt>
            <dd className="mt-0.5 font-display text-xl font-extrabold">
              {paidCount}
            </dd>
          </div>
        </dl>
      </div>

      {/* Tabs — profile, history, notifications each on their own. */}
      <div
        role="tablist"
        aria-label="Account sections"
        className="mt-8 flex gap-1 overflow-x-auto border-b border-line"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              tab === t.id
                ? "border-copper text-ink"
                : "border-transparent text-slate hover:text-ink"
            }`}
          >
            {t.label}
            {t.badge && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  t.id === "notifications" && unread > 0
                    ? "bg-copper text-white"
                    : "bg-mist text-slate"
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <h2 className="font-display text-lg font-extrabold">
            Profile details
          </h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-4">
              <dt className="font-semibold text-slate">Full name</dt>
              <dd className="font-semibold">{customer.name}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-4">
              <dt className="font-semibold text-slate">Email</dt>
              <dd className="break-words font-semibold">{customer.email}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-4">
              <dt className="font-semibold text-slate">Phone / WhatsApp</dt>
              <dd className="font-semibold">{customer.phone || "—"}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-4">
              <dt className="font-semibold text-slate">Account type</dt>
              <dd className="font-semibold">
                {customer.role === "super_admin"
                  ? "Super admin — can manage the store and its admins"
                  : customer.role === "admin"
                    ? "Admin — can manage the store"
                    : "Customer"}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-semibold text-slate">Member since</dt>
              <dd className="font-semibold">
                {new Date(customer.createdAt).toLocaleDateString("en-NG", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="mt-6 rounded-full border border-line px-5 py-2.5 text-sm font-semibold transition hover:border-ink"
          >
            Sign out
          </button>
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-6">
          <h2 className="font-display text-lg font-extrabold">
            Order history
          </h2>
          <p className="mt-1 text-sm text-slate">
            Every order you placed, newest first — with its payment and
            delivery status.
          </p>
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
                  {o.paymentMethod === "Bank transfer" &&
                    o.paymentStatus !== "paid" &&
                    o.status !== "cancelled" && (
                      <Link
                        href={`/checkout/bank-transfer?order=${o.id}`}
                        className="mt-3 inline-block rounded-full border border-copper px-4 py-2 text-sm font-semibold text-copper transition hover:bg-copper/10"
                      >
                        Complete payment
                      </Link>
                    )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === "notifications" && (
        <div className="mt-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold">
              Notifications
            </h2>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                disabled={markingAll}
                className="text-sm font-bold text-copper transition hover:underline disabled:opacity-50"
              >
                {markingAll ? "Marking…" : "Mark all as read"}
              </button>
            )}
          </div>
          <p className="mt-1 text-sm text-slate">
            Order updates and payment confirmations. Tap one to mark it
            read, or mark them all read at once.
          </p>
          {notesLoading ? (
            <p className="mt-4 text-slate">Loading your notifications…</p>
          ) : notes.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
              No notifications yet — order updates and payment confirmations
              will show up here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {notes.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => markRead(n)}
                    className="block w-full rounded-2xl border border-line bg-surface p-5 text-left shadow-sm transition hover:border-ink/50"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-bold leading-5">{n.title}</span>
                      {!n.read && (
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-copper"
                          aria-label="Unread"
                        />
                      )}
                    </span>
                    <span className="mt-1 block text-sm leading-6 text-slate">
                      {n.message}
                    </span>
                    <span className="mt-1 block text-xs text-slate">
                      {new Date(n.createdAt).toLocaleString("en-NG")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
