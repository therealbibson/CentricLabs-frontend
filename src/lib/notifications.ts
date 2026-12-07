"use client";

import { API_URL } from "./api";
import { getCustomerToken } from "./auth";

// In-app notifications: the same backend feed serves two audiences.
// An admin customer's JWT reads the admin feed (new orders, payments,
// transfer claims); any other customer JWT reads that customer's own
// feed (order status, payment confirmations). The backend decides the
// audience from the token — the frontend only sends the right one.
export interface AppNotification {
  id: string;
  audience: string;
  type: string;
  title: string;
  message: string;
  orderId?: string;
  read: boolean;
  createdAt: string;
}

async function notificationFetch<T>(
  path: string,
  token: string | null,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export const fetchAdminNotifications = () =>
  notificationFetch<AppNotification[]>(
    "/api/notifications",
    getCustomerToken(),
  );

export const fetchAdminUnreadCount = () =>
  notificationFetch<{ unread: number }>(
    "/api/notifications/unread-count",
    getCustomerToken(),
  );

export const markAdminNotificationRead = (id: string) =>
  notificationFetch<AppNotification>(`/api/notifications/${id}/read`, getCustomerToken(), {
    method: "POST",
  });

export const markAllAdminNotificationsRead = () =>
  notificationFetch<{ read: number }>(
    "/api/notifications/read-all",
    getCustomerToken(),
    { method: "POST" },
  );

export const fetchCustomerNotifications = () =>
  notificationFetch<AppNotification[]>(
    "/api/notifications",
    getCustomerToken(),
  );

export const markCustomerNotificationRead = (id: string) =>
  notificationFetch<AppNotification>(
    `/api/notifications/${id}/read`,
    getCustomerToken(),
    { method: "POST" },
  );

export const markAllCustomerNotificationsRead = () =>
  notificationFetch<{ read: number }>(
    "/api/notifications/read-all",
    getCustomerToken(),
    { method: "POST" },
  );
