import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS, FALLBACK_SERVICES } from "./fallback";
import { fetchWithRetry } from "./fetchRetry";

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  description: string;
  stock: number;
  badge?: string;
  // The one product shown in the home page hero (at most one is set).
  hero?: boolean;
  image: string;
}

export interface Service {
  id: string;
  name: string;
  tagline: string;
  description: string;
  startingFrom: number;
  features: string[];
}

export interface OrderResponse {
  id: string;
  total: number;
  paymentMethod: string;
  paymentStatus?: "unpaid" | "paid";
  paymentReference?: string;
  transferClaimedAt?: string;
  transferReference?: string;
  status?: string;
  createdAt: string;
  // Returned only once at order creation; lets a guest reopen/claim.
  accessToken?: string;
}

export interface ContactSettings {
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  openingHours: string;
  instagram: string;
  facebook: string;
  x: string;
  linkedin: string;
  telegram: string;
}

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  email: "centurytech.it@gmail.com",
  phone: "",
  whatsapp: "",
  address: "",
  openingHours: "",
  instagram: "",
  facebook: "",
  x: "",
  linkedin: "",
  telegram: "",
};

// Bank details for receiving payments — managed in Admin → Settings,
// shown to customers at bank-transfer checkout via /api/config.
export interface BankSettings {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export const DEFAULT_BANK_SETTINGS: BankSettings = {
  bankName: "",
  accountNumber: "",
  accountName: "",
};

export interface HeroSettings {
  imageUrl: string;
}

export const DEFAULT_HERO_SETTINGS: HeroSettings = { imageUrl: "" };

export interface PublicConfig {
  bank: {
    name: string;
    accountNumber: string;
    accountName: string;
    configured: boolean;
  };
  payments: { paystack: boolean; flutterwave: boolean };
  notifications: { email: boolean };
  contact?: ContactSettings;
  hero?: HeroSettings;
}

// Public store configuration — the bank account a transfer goes to and
// which online providers are connected. No secrets in here by design.
export async function fetchContactSettings(): Promise<ContactSettings> {
  try {
    const config = await fetchPublicConfig();
    return { ...DEFAULT_CONTACT_SETTINGS, ...(config.contact ?? {}) };
  } catch {
    return DEFAULT_CONTACT_SETTINGS;
  }
}

export async function fetchPublicConfig(): Promise<PublicConfig> {
  const res = await fetchWithRetry(`${API_URL}/api/config`, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load store configuration");
  return (await res.json()) as PublicConfig;
}

// Bank transfer: tell the store the money was sent. Only the reference
// the buyer typed is sent — the order id in the URL is the lookup.
export async function claimTransfer(
  orderId: string,
  body: { reference?: string },
  token?: string,
  orderToken?: string,
): Promise<OrderResponse> {
  const res = await fetch(
    `${API_URL}/api/orders/${encodeURIComponent(orderId)}/claim-transfer`,
    {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(orderToken ? { "X-Order-Token": orderToken } : {}),
    },
    body: JSON.stringify(body),
    },
  );
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Could not record the transfer");
  }
  return (await res.json()) as OrderResponse;
}

export type PaymentProvider = "paystack" | "flutterwave";

export interface PaymentInitResponse {
  authorization_url: string;
  reference: string;
  orderId: string;
}

export interface PaymentVerifyResponse {
  paid: boolean;
  // True when the provider said the payment was abandoned/cancelled and
  // the order was cancelled with it — no money taken, cart still saved.
  cancelled?: boolean;
  message?: string;
  order?: {
    id: string;
    total: number;
    paymentMethod: string;
    paymentStatus?: "unpaid" | "paid";
    status: string;
    customer: { name: string; phone: string; email?: string; address: string };
  };
}

// Start an online payment. The server re-prices the cart from its own
// catalogue, creates the order, and returns the provider's payment page
// URL to redirect the browser to. No secret key is involved here.
export async function initializePayment(
  provider: PaymentProvider,
  body: {
    customer: { name: string; phone: string; email: string; address: string };
    items: { id: string; qty: number }[];
  },
  token?: string,
): Promise<PaymentInitResponse> {
  const res = await fetch(`${API_URL}/api/payments/${encodeURIComponent(provider)}/initialize`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Could not start the online payment");
  }
  return (await res.json()) as PaymentInitResponse;
}

// Verify a payment after the provider redirects back. Only a paid: true
// answer means the money arrived — anything else must be shown as a
// failure, never as an order success.
export async function verifyPayment(
  provider: PaymentProvider,
  body: { reference: string; transaction_id?: string },
): Promise<PaymentVerifyResponse> {
  const res = await fetch(`${API_URL}/api/payments/${encodeURIComponent(provider)}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Could not verify the payment");
  }
  return (await res.json()) as PaymentVerifyResponse;
}

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

// Last-good copy of the live catalogue, saved in the browser whenever
// a fetch succeeds. On a bad connection the shop shows the real
// products, prices and stock from the last time it loaded — including
// products added since the samples were written — instead of the
// embedded samples. Only when there is no saved copy do we fall back
// to the samples. A failed or full store is swallowed: the shop still
// works, it just has no last-good copy to fall back on.
const CACHE_PREFIX = "centriclabs-cache:";

function readCache<T>(key: string): T | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T): void {
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data));
  } catch {
    // Storage full or unavailable (private mode) — ignore.
  }
}

async function getJson<T>(path: string, fallback: T, cacheKey: string): Promise<T> {
  try {
    const res = await fetchWithRetry(`${API_URL}${path}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = (await res.json()) as T;
    writeCache(cacheKey, data);
    return data;
  } catch {
    // Backend unreachable after retries — show the last good data we
    // actually loaded, not the embedded samples. Only when there is
    // no saved copy do we fall back to the samples.
    return readCache<T>(cacheKey) ?? fallback;
  }
}

export function fetchProducts(): Promise<Product[]> {
  return getJson<Product[]>("/api/products", FALLBACK_PRODUCTS, "products");
}

export async function fetchProduct(
  id: string,
): Promise<Product | undefined> {
  try {
    const res = await fetchWithRetry(`${API_URL}/api/products/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
    // A 404 means the product was removed from the catalogue — do NOT
    // fall back to the embedded copy, or a deleted product would still
    // show (and sell) on its detail page.
    if (res.status === 404) return undefined;
    if (!res.ok) throw new Error(`API ${res.status}`);
    const product = (await res.json()) as Product;
    writeCache(`product:${id}`, product);
    return product;
  } catch {
    // Backend unreachable — show the last good copy of this product,
    // then the embedded sample.
    return (
      readCache<Product>(`product:${id}`) ??
      FALLBACK_PRODUCTS.find((p) => p.id === id)
    );
  }
}

export function fetchCategories(): Promise<string[]> {
  return getJson<string[]>("/api/categories", FALLBACK_CATEGORIES, "categories");
}

export function fetchServices(): Promise<Service[]> {
  return getJson<Service[]>("/api/services", FALLBACK_SERVICES, "services");
}

export async function createOrder(
  body: {
    customer: { name: string; phone: string; email?: string; address: string };
    items: { id: string; name: string; price: number; qty: number }[];
    paymentMethod: string;
  },
  token?: string,
): Promise<OrderResponse> {
  const res = await fetch(`${API_URL}/api/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Could not place order");
  }
  return (await res.json()) as OrderResponse;
}

export async function createQuote(body: {
  serviceId: string;
  name: string;
  phone: string;
  email?: string;
  details: string;
}): Promise<{ id: string; message: string }> {
  const res = await fetch(`${API_URL}/api/quotes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Could not send quote request");
  }
  return (await res.json()) as { id: string; message: string };
}

export function formatNGN(n: number): string {
  return `₦${n.toLocaleString("en-NG")}`;
}
