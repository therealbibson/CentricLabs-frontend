"use client";

// Customer auth API + token storage. Kept separate from lib/api.ts so
// api.ts can import the token getter without a circular import (this
// file defines its own API_URL — same value, same env var).
// One token for everything: admins are customer accounts with
// role "admin", so the customer JWT opens /admin too — there is no
// separate admin login any more.

export const CUSTOMER_TOKEN_KEY = "centriclabs-customer-token";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  // "admin" unlocks /admin and admin mail; "customer" is the default.
  role: "customer" | "admin";
  createdAt: string;
}

export interface CustomerOrder {
  id: string;
  customer: { name: string; phone: string; email?: string; address: string };
  items: { id: string; name: string; price: number; qty: number }[];
  total: number;
  paymentMethod: string;
  paymentStatus?: "unpaid" | "paid";
  paymentReference?: string;
  status: string;
  createdAt: string;
}

export function getCustomerToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CUSTOMER_TOKEN_KEY);
}

export function setCustomerToken(token: string) {
  localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
}

export function clearCustomerToken() {
  localStorage.removeItem(CUSTOMER_TOKEN_KEY);
}

async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getCustomerToken();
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

export async function registerCustomer(body: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<{ token: string; customer: Customer }> {
  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Could not create your account");
  }
  return (await res.json()) as { token: string; customer: Customer };
}

export async function loginCustomer(body: {
  email: string;
  password: string;
}): Promise<{ token: string; customer: Customer }> {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Could not sign you in");
  }
  return (await res.json()) as { token: string; customer: Customer };
}

export const fetchMe = () => authFetch<Customer>("/api/auth/me");

export const fetchMyOrders = () =>
  authFetch<CustomerOrder[]>("/api/auth/me/orders");
