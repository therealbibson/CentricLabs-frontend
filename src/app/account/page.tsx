"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { fetchMyOrders, type CustomerOrder } from "@/lib/auth";
import {
  fetchCustomerNotifications,
  markCustomerNotificationRead,
  markAllCustomerNotificationsRead,
  type AppNotification,
} from "@/lib/notifications";
import { formatNGN } from "@/lib/api";
import AccountSettings, { type SettingsPage } from "@/components/AccountSettings";

type Tab = "profile" | "orders" | "notifications" | "settings";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

// My account, Jumia-style: a menu down the side listing the sections,
// with the section itself on the right. On a phone the menu is a list
// first — tap a section to open it, with a back link to the menu — the
// way Jumia's mobile account works. The menu shows who you are (avatar,
// name, email); the full details live once, in My Profile.
function ProfileSummary({
  name,
  email,
  role,
}: {
  name: string;
  email: string;
  role: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <span
        aria-hidden="true"
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-copper/10 font-display text-2xl font-extrabold text-copper ring-1 ring-copper/25"
      >
        {initials(name)}
      </span>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 break-words font-display text-lg font-extrabold leading-6">
          {name}
          {role === "super_admin" ? (
            <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-bold text-white">
              Super admin
            </span>
          ) : role === "admin" ? (
            <span className="rounded-full bg-copper/10 px-2.5 py-0.5 text-xs font-bold text-copper">
              Admin
            </span>
          ) : null}
        </p>
        <p className="mt-0.5 break-words text-sm text-slate">{email}</p>
      </div>
    </div>
  );
}

// The section — and the settings sub-page — live in the URL, so each
// tap is a real history entry: the phone back button steps back
// through the account pages instead of jumping out to the store.
// /account is the menu on phones (profile on desktop);
// /account?section=orders opens Orders;
// /account?section=settings&settings=addresses opens that setting.
function AccountContent() {
  const { customer, isLoggedIn, loading, logout } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sectionParam = searchParams.get("section");
  const tab: Tab =
    sectionParam === "orders" ||
    sectionParam === "notifications" ||
    sectionParam === "settings" ||
    sectionParam === "profile"
      ? sectionParam
      : "profile";
  const settingsParam = searchParams.get("settings");
  const settingsPage: SettingsPage | null =
    settingsParam === "profile" ||
    settingsParam === "password" ||
    settingsParam === "addresses" ||
    settingsParam === "close"
      ? settingsParam
      : null;
  // Phones only: the menu list shows when no section is in the URL.
  const mobileOpen = searchParams.has("section");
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

  function signOut() {
    logout();
    router.push("/");
  }

  function openSection(id: Tab) {
    router.push(`/account?section=${id}`);
  }

  function openSettingsPage(page: SettingsPage | null) {
    router.push(
      page
        ? `/account?section=settings&settings=${page}`
        : "/account?section=settings",
    );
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
    .filter((o) => o.status !== "cancelled" && o.paymentStatus === "paid")
    .reduce((s, o) => s + o.total, 0);
  const paidCount = orders.filter((o) => o.paymentStatus === "paid").length;
  const isAdmin =
    customer.role === "admin" || customer.role === "super_admin";
  const memberSince = new Date(customer.createdAt).toLocaleDateString(
    "en-NG",
    { day: "numeric", month: "long", year: "numeric" },
  );

  const menu: {
    id: Tab;
    label: string;
    badge?: string;
    unreadBadge?: boolean;
  }[] = [
    { id: "profile", label: "My Profile" },
    { id: "orders", label: "My Orders", badge: String(orders.length) },
    {
      id: "notifications",
      label: "Notifications",
      badge: unread > 0 ? `${unread} new` : undefined,
      unreadBadge: unread > 0,
    },
    { id: "settings", label: "Settings" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        My account
      </h1>

      <div className="mt-6 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
        {/* Sidebar — desktop: who you are, the menu, sign out. */}
        <aside className="hidden lg:block">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <ProfileSummary
              name={customer.name}
              email={customer.email}
              role={customer.role}
            />
            {isAdmin && (
              <Link
                href="/admin"
                className="mt-5 block rounded-full bg-ink px-5 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-ink/90"
              >
                Dashboard
              </Link>
            )}
          </div>

          <nav aria-label="Account sections" className="mt-4 space-y-1">
            {menu.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => openSection(m.id)}
                aria-current={tab === m.id ? "page" : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  tab === m.id
                    ? "bg-copper text-white"
                    : "text-ink hover:bg-mist"
                }`}
              >
                {m.label}
                {m.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      tab === m.id
                        ? "bg-white/20 text-white"
                        : m.unreadBadge
                          ? "bg-copper text-white"
                          : "bg-mist text-slate"
                    }`}
                  >
                    {m.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="mt-6 space-y-3 border-t border-line pt-6">
            <Link
              href="/shop"
              className="block text-sm font-semibold text-slate transition hover:text-ink"
            >
              ← Back to store
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="w-full rounded-full border border-line px-5 py-2.5 text-sm font-semibold transition hover:border-ink"
            >
              Sign out
            </button>
          </div>
        </aside>

        {/* Menu list — phones: tap a section to open it. */}
        {!mobileOpen && (
          <div className="lg:hidden">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
              <ProfileSummary
                name={customer.name}
                email={customer.email}
                role={customer.role}
              />
              {isAdmin && (
                <Link
                  href="/admin"
                  className="mt-5 block rounded-full bg-ink px-5 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-ink/90"
                >
                  Dashboard
                </Link>
              )}
            </div>

            <nav aria-label="Account sections" className="mt-4 space-y-3">
              {menu.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => openSection(m.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-5 py-4 text-left text-sm font-semibold shadow-sm transition hover:border-ink/50"
                >
                  {m.label}
                  <span className="flex items-center gap-2">
                    {m.badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          m.unreadBadge
                            ? "bg-copper text-white"
                            : "bg-mist text-slate"
                        }`}
                      >
                        {m.badge}
                      </span>
                    )}
                    <span aria-hidden="true" className="text-slate">
                      ›
                    </span>
                  </span>
                </button>
              ))}
            </nav>

            <div className="mt-6 space-y-3">
              <Link
                href="/shop"
                className="block rounded-2xl border border-line bg-surface px-5 py-4 text-sm font-semibold shadow-sm transition hover:border-ink/50"
              >
                ← Back to store
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="w-full rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold transition hover:border-ink"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        {/* Section content — always on desktop, only once opened on phones. */}
        <div
          className={mobileOpen ? "mt-2 lg:mt-0" : "hidden lg:block"}
        >
          {mobileOpen && (
            <button
              type="button"
              onClick={() => router.push("/account")}
              className="mb-4 text-sm font-semibold text-slate transition hover:text-ink lg:hidden"
            >
              ← Account menu
            </button>
          )}

          {tab === "profile" && (
            <div>
              <h2 className="font-display text-lg font-extrabold">
                My Profile
              </h2>
              <p className="mt-1 text-sm text-slate">
                Your details, and your shopping at a glance.
              </p>

              <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
                  <dt className="text-[11px] font-semibold tracking-wider text-slate">
                    ORDERS
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-extrabold">
                    {orders.length}
                  </dd>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
                  <dt className="text-[11px] font-semibold tracking-wider text-slate">
                    TOTAL SPENT
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-extrabold">
                    {formatNGN(totalSpent)}
                  </dd>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
                  <dt className="text-[11px] font-semibold tracking-wider text-slate">
                    PAID ORDERS
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-extrabold">
                    {paidCount}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-2xl border border-line bg-surface p-6 shadow-sm">
                <h3 className="font-display text-base font-extrabold">
                  Profile details
                </h3>
                <dl className="mt-4 space-y-4 text-sm">
                  <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-4">
                    <dt className="font-semibold text-slate">Full name</dt>
                    <dd className="font-semibold">{customer.name}</dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-4">
                    <dt className="font-semibold text-slate">Email</dt>
                    <dd className="break-words font-semibold">
                      {customer.email}
                    </dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-4">
                    <dt className="font-semibold text-slate">
                      Phone / WhatsApp
                    </dt>
                    <dd className="font-semibold">
                      {customer.phone || "—"}
                    </dd>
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
                    <dd className="font-semibold">{memberSince}</dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div>
              <h2 className="font-display text-lg font-extrabold">
                My Orders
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
                        <p className="font-mono text-sm font-semibold">
                          {o.id}
                        </p>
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
                          <li
                            key={it.id}
                            className="flex justify-between gap-3"
                          >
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
                            href={`/checkout/bank-transfer?order=${encodeURIComponent(o.id)}`}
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
            <div>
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
                  No notifications yet — order updates and payment
                  confirmations will show up here.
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

          {tab === "settings" && (
            <AccountSettings page={settingsPage} onOpenPage={openSettingsPage} />
          )}
        </div>
      </div>
    </div>
  );
}

// useSearchParams() needs a Suspense boundary in the App Router, or the
// production build fails.
export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
          <p className="text-slate">Loading your account…</p>
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
