"use client";

import {
  API_URL,
  type BankSettings,
  type ContactSettings,
  type HeroSettings,
  type Product,
} from "./api";
import { getCustomerToken } from "./auth";
import { fetchWithRetry } from "./fetchRetry";

// Admin API calls use the customer JWT — admins are customer accounts
// with role "admin" (super admins: "super_admin"), so there is no
// separate admin token or admin login any more. A 401 means the
// session expired (sign in again); a 403 means the account is signed
// in but lacks the required role — plain admins cannot change roles,
// only super admins can.

export interface AdminOrder {
  id: string;
  customer: { name: string; phone: string; email?: string; address: string };
  items: { id: string; name: string; price: number; qty: number }[];
  total: number;
  paymentMethod: string;
  paymentStatus?: "unpaid" | "paid";
  paymentReference?: string;
  transferClaimedAt?: string;
  transferReference?: string;
  status: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
  createdAt: string;
}

export interface AdminQuote {
  id: string;
  serviceId: string;
  name: string;
  phone: string;
  email?: string;
  details: string;
  status: "new" | "contacted" | "done";
  createdAt: string;
}

export interface AdminStats {
  totalProducts: number;
  totalOrders: number;
  revenue: number;
  pendingQuotes: number;
  totalQuotes: number;
  lowStock: Product[];
  recentOrders: AdminOrder[];
}

export interface Customer {
  id?: string;
  name: string;
  email?: string;
  phone: string;
  // Registered accounts only — guests have no id or role.
  role?: "customer" | "admin" | "super_admin";
  // Registered accounts only. Legacy accounts created before
  // verification existed count as verified (the server sends true
  // when the field is missing). Guests have no value.
  emailVerified?: boolean;
  // Registered accounts only — the date the account was created,
  // for the Customers page sort. Guests have no value.
  createdAt?: string;
  orders: number;
  totalSpent: number;
  quotes: number;
  lastSeen: string;
  registered?: boolean;
}

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getCustomerToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init?.headers ?? {}),
  };
  // Reads retry on a dropped connection (a GET is safe to repeat, and
  // the minute-by-minute refreshes would otherwise flash an error on
  // every transient drop); writes keep the plain fetch — a dropped
  // response could mean the server already did the work.
  const isGet = !init?.method || init.method.toUpperCase() === "GET";
  const res = isGet
    ? await fetchWithRetry(`${API_URL}${path}`, { ...init, headers })
    : await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status === 401) {
    throw new Error("Your session expired — please sign in again.");
  }
  if (res.status === 403) {
    // The server explains the refusal (e.g. only a super admin can
    // change roles, or the last super admin cannot be removed) —
    // show its words instead of a generic message.
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "You do not have access to do that.");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export const fetchAdminStats = () => adminFetch<AdminStats>("/api/admin/stats");
export const fetchAdminOrders = () => adminFetch<AdminOrder[]>("/api/orders");
export const fetchAdminCustomers = () =>
  adminFetch<Customer[]>("/api/admin/customers");
export const fetchAdminQuotes = () => adminFetch<AdminQuote[]>("/api/admin/quotes");
export const fetchAdminProducts = () => adminFetch<Product[]>("/api/products");
export const fetchContactSettingsAdmin = () =>
  adminFetch<ContactSettings>("/api/admin/contact-settings");
export const updateContactSettingsAdmin = (body: ContactSettings) =>
  adminFetch<ContactSettings>("/api/admin/contact-settings", {
    method: "PUT",
    body: JSON.stringify(body),
  });

// Bank details for receiving payments (Admin → Settings). Customers
// see them at bank-transfer checkout through the public config.
export const fetchBankSettingsAdmin = () =>
  adminFetch<BankSettings>("/api/admin/bank-settings");
export const updateBankSettingsAdmin = (body: BankSettings) =>
  adminFetch<BankSettings>("/api/admin/bank-settings", {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const fetchHeroSettingsAdmin = () =>
  adminFetch<HeroSettings>("/api/admin/hero-settings");
export const updateHeroSettingsAdmin = (body: HeroSettings) =>
  adminFetch<HeroSettings>("/api/admin/hero-settings", {
    method: "PUT",
    body: JSON.stringify(body),
  });

// Promote a registered customer to admin or super admin, or take it
// away. Only a super admin can do this — the server refuses plain
// admins with a 403, and refuses to remove the last super admin.
export const makeAdmin = (id: string) =>
  adminFetch<{ id: string; role: string }>(
    `/api/admin/customers/${encodeURIComponent(id)}/make-admin`,
    { method: "POST" },
  );

export const makeSuperAdmin = (id: string) =>
  adminFetch<{ id: string; role: string }>(
    `/api/admin/customers/${encodeURIComponent(id)}/make-super-admin`,
    { method: "POST" },
  );

export const removeAdmin = (id: string) =>
  adminFetch<{ id: string; role: string }>(
    `/api/admin/customers/${encodeURIComponent(id)}/remove-admin`,
    { method: "POST" },
  );

export const updateOrderStatus = (id: string, status: AdminOrder["status"]) =>
  adminFetch<{ id: string; status: string }>(`/api/orders/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });

// Bank transfer / pay on delivery: the admin records that the money
// arrived. The buyer is told their payment is confirmed.
export const markOrderPaid = (id: string) =>
  adminFetch<AdminOrder>(`/api/admin/orders/${encodeURIComponent(id)}/mark-paid`, {
    method: "POST",
  });

export const updateQuoteStatus = (id: string, status: AdminQuote["status"]) =>
  adminFetch<{ id: string; status: string }>(`/api/quotes/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });

export const createProduct = (body: Partial<Product>) =>
  adminFetch<Product>("/api/products", {
    method: "POST",
    body: JSON.stringify(body),
  });

// Upload a product photo to Cloudinary via the backend. Unlike adminFetch,
// this must NOT set a Content-Type header — the browser sets the multipart
// boundary for the FormData body. Returns the web-sized Cloudinary URL to
// store as the product's image.
// Error from the upload endpoint that carries the HTTP status, so the
// caller can tell a server-side failure (5xx — fall back to storing
// the image with the product) from a client/auth failure (4xx — show
// the error and do not fall back).
export class UploadError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "UploadError";
    this.status = status;
  }
}

export async function uploadProductImage(file: File): Promise<{ url: string }> {
  const token = getCustomerToken();
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${API_URL}/api/admin/upload-image`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (res.status === 401) {
    throw new UploadError(401, "Your session expired — please sign in again.");
  }
  if (res.status === 403) {
    throw new UploadError(403, "You do not have admin access.");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new UploadError(
      res.status,
      data.error ?? `Image upload failed (${res.status})`
    );
  }
  return (await res.json()) as { url: string };
}

export const updateProduct = (id: string, body: Partial<Product>) =>
  adminFetch<Product>(`/api/products/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const deleteProduct = (id: string) =>
  adminFetch<{ deleted: string }>(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
