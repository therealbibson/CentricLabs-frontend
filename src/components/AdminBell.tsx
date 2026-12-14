"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconBell } from "@/components/admin-ui";
import {
  fetchAdminNotifications,
  fetchAdminUnreadCount,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  type AppNotification,
} from "@/lib/notifications";

// Admin notification bell — unread count on the bell, newest-first list
// in a dropdown. Polls every minute so a new order, transfer claim or
// quote request shows up without a page reload. Tapping an item marks
// it read (and jumps to Orders for an order, or Quotes for a quote
// request). The panel is capped to the viewport width so it never
// spills off a phone screen.
export default function AdminBell() {
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);

  const loadCount = useCallback(() => {
    void fetchAdminUnreadCount()
      .then((r) => setUnread(r.unread))
      .catch(() => {
        // Bell stays quiet when the API is unreachable — the orders
        // list is still the source of truth.
      });
  }, []);

  useEffect(() => {
    loadCount();
    const t = window.setInterval(loadCount, 60_000);
    return () => window.clearInterval(t);
  }, [loadCount]);

  // Close the panel when the user taps anywhere outside it.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open ]);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setLoading(true);
    setError("");
    void fetchAdminNotifications()
      .then((list) => {
        setNotes(list);
        setUnread(list.filter((n) => !n.read).length);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }

  function markRead(note: AppNotification) {
    if (note.read) return;
    void markAdminNotificationRead(note.id)
      .then(() => {
        setNotes((prev) =>
          prev.map((n) => (n.id === note.id ? { ...n, read: true } : n)),
        );
        setUnread((u) => Math.max(0, u - 1));
      })
      .catch(() => {
        // Read state is cosmetic — a failed mark is ignored silently.
      });
  }

  function markAllRead() {
    if (unread === 0 || markingAll) return;
    setMarkingAll(true);
    void markAllAdminNotificationsRead()
      .then(() => {
        setNotes((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnread(0);
      })
      .catch(() => {
        // Read state is cosmetic — a failed mark is ignored silently.
      })
      .finally(() => setMarkingAll(false));
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
        aria-expanded={open}
        className="relative rounded-lg border border-line bg-surface p-2.5 text-slate transition hover:border-ink hover:text-ink"
      >
        <IconBell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-copper px-1 text-[11px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-surface shadow-lg max-lg:fixed max-lg:left-4 max-lg:right-4 max-lg:top-[4.5rem] max-lg:mt-0 max-lg:w-auto">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <p className="text-sm font-extrabold">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                disabled={markingAll}
                className="text-xs font-bold text-copper transition hover:underline disabled:opacity-50"
              >
                {markingAll ? "Marking…" : "Mark all as read"}
              </button>
            )}
          </div>
          {loading ? (
            <p className="px-4 py-6 text-sm text-slate">Loading…</p>
          ) : error ? (
            <p className="px-4 py-6 text-sm font-semibold text-red-700">{error}</p>
          ) : notes.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate">
              No notifications yet — new orders, payments and transfer
              claims will show up here.
            </p>
          ) : (
            <ul className="max-h-[65dvh] touch-pan-y overflow-y-auto lg:max-h-96">
              {notes.map((n) => {
                const body = (
                  <>
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-bold leading-5">{n.title}</span>
                      {!n.read && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-copper" aria-label="Unread" />
                      )}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate">
                      {n.message}
                    </span>
                    <span className="mt-1 block text-[11px] text-slate">
                      {new Date(n.createdAt).toLocaleString("en-NG")}
                    </span>
                  </>
                );
                // Orders open the orders list; quote requests open the
                // quotes list; anything else just marks read.
                const href = n.orderId
                  ? "/admin/orders"
                  : n.type === "quote_received"
                    ? "/admin/quotes"
                    : null;
                return (
                  <li key={n.id} className="border-b border-line last:border-0">
                    {href ? (
                      <Link
                        href={href}
                        onClick={() => {
                          markRead(n);
                          setOpen(false);
                        }}
                        className="block px-4 py-3 text-sm transition hover:bg-mist"
                      >
                        {body}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markRead(n)}
                        className="block w-full px-4 py-3 text-left text-sm transition hover:bg-mist"
                      >
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
