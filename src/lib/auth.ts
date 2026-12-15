"use client";

// Customer auth API + token storage. Kept separate from lib/api.ts so
// api.ts can import the token getter without a circular import (this
// file defines its own API_URL — same value, same env var).
// One token for everything: admins are customer accounts with
// role "admin", so the customer JWT opens /admin too — there is no
// separate admin login any more.

import { fetchWithRetry } from "./fetchRetry";

export const CUSTOMER_TOKEN_KEY = "centriclabs-customer-token";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  // "admin" unlocks /admin and admin mail; "super_admin" unlocks all
  // of that plus adding and removing admins; "customer" is the default.
  role: "customer" | "admin" | "super_admin";
  // False until the signup code is entered (verifyEmail). Accounts
  // created before verification existed count as verified.
  emailVerified?: boolean;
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
  transferClaimedAt?: string;
  transferReference?: string;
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
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init?.headers ?? {}),
  };
  // Reads retry on a dropped connection (a GET is safe to repeat);
  // writes keep the plain fetch — a dropped response could mean the
  // server already did the work, so they are never retried here.
  const isGet = !init?.method || init.method.toUpperCase() === "GET";
  const res = isGet
    ? await fetchWithRetry(`${API_URL}${path}`, { ...init, headers })
    : await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw apiError(data.error ?? `Request failed (${res.status})`, data.code);
  }
  return (await res.json()) as T;
}

// Errors from the API carry a machine-readable `code` when the UI
// needs to branch on it (e.g. EMAIL_NOT_VERIFIED shows the code step
// instead of a dead error). Attach it to the thrown Error.
export function apiError(message: string, code?: string): Error {
  const err = new Error(message) as Error & { code?: string };
  if (typeof code === "string" && code) err.code = code;
  return err;
}

export function errorCode(err: unknown): string | undefined {
  return (err as { code?: string } | null)?.code;
}

export interface RegisterResult {
  customer: Customer;
  // Registration creates the account UNVERIFIED — no token here. The
  // account is verified only when the code is entered (verifyEmail).
  verificationRequired: boolean;
  emailSent: boolean;
  message: string;
}

export async function registerCustomer(body: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<RegisterResult> {
  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw apiError(data.error ?? "Could not create your account", data.code);
  }
  return (await res.json()) as RegisterResult;
}

export async function verifyEmail(body: {
  email: string;
  code: string;
}): Promise<{ token: string; customer: Customer }> {
  const res = await fetch(`${API_URL}/api/auth/verify-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw apiError(data.error ?? "Could not verify your email", data.code);
  }
  return (await res.json()) as { token: string; customer: Customer };
}

export async function resendCode(body: {
  email: string;
  purpose: "signup" | "password-reset";
}): Promise<{ message: string; emailSent: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/resend-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw apiError(data.error ?? "Could not resend the code", data.code);
  }
  return (await res.json()) as { message: string; emailSent: boolean };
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
    throw apiError(data.error ?? "Could not sign you in", data.code);
  }
  return (await res.json()) as { token: string; customer: Customer };
}

export async function forgotPassword(body: {
  email: string;
}): Promise<{ message: string }> {
  const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw apiError(data.error ?? "Could not send the code", data.code);
  }
  return (await res.json()) as { message: string };
}

export async function resetPassword(body: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<{ message: string }> {
  const res = await fetch(`${API_URL}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw apiError(data.error ?? "Could not reset your password", data.code);
  }
  return (await res.json()) as { message: string };
}

export const fetchMe = () => authFetch<Customer>("/api/auth/me");

export const fetchMyOrders = () =>
  authFetch<CustomerOrder[]>("/api/auth/me/orders");

// ---- Settings: your own profile, password, addresses, account ----

export const updateMyProfile = (body: { name: string; phone?: string }) =>
  authFetch<Customer>("/api/auth/me", {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const changeMyPassword = (body: {
  currentPassword: string;
  newPassword: string;
}) =>
  authFetch<{ token: string; customer: Customer }>(
    "/api/auth/me/change-password",
    { method: "POST", body: JSON.stringify(body) },
  );

export interface SavedAddress {
  id: string;
  label: string;
  name: string;
  phone?: string;
  address: string;
  city?: string;
  isDefault: boolean;
}

export interface AddressInput {
  label: string;
  name: string;
  phone?: string;
  address: string;
  city?: string;
  isDefault?: boolean;
}

export const fetchMyAddresses = () =>
  authFetch<SavedAddress[]>("/api/auth/me/addresses");

export const addMyAddress = (body: AddressInput) =>
  authFetch<SavedAddress[]>("/api/auth/me/addresses", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const updateMyAddress = (id: string, body: AddressInput) =>
  authFetch<SavedAddress[]>(
    `/api/auth/me/addresses/${encodeURIComponent(id)}`,
    { method: "PUT", body: JSON.stringify(body) },
  );

export const deleteMyAddress = (id: string) =>
  authFetch<SavedAddress[]>(
    `/api/auth/me/addresses/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );

export const setDefaultMyAddress = (id: string) =>
  authFetch<SavedAddress[]>(
    `/api/auth/me/addresses/${encodeURIComponent(id)}/default`,
    { method: "POST" },
  );

export const closeMyAccount = (body: { password: string }) =>
  authFetch<{ message: string }>("/api/auth/me", {
    method: "DELETE",
    body: JSON.stringify(body),
  });

// One order by its reference — the bank-transfer page loads it so the
// buyer sees the true total and the transfer steps live there, not on
// the checkout page. Guests fetch by the order id itself; a signed-in
// buyer can only fetch their own order (the server enforces it).
export const fetchOrder = (id: string, orderToken?: string) =>
  authFetch<CustomerOrder>(`/api/orders/${encodeURIComponent(id)}`, {
    headers: orderToken ? { "X-Order-Token": orderToken } : undefined,
  });
