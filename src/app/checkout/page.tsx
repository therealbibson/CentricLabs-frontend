"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { fetchMyAddresses, getCustomerToken, type SavedAddress } from "@/lib/auth";
import {
  createOrder,
  formatNGN,
  initializePayment,
  verifyPayment,
  type PaymentProvider,
} from "@/lib/api";

const PAYMENT_METHODS = [
  "Pay on delivery (Lagos)",
  "Bank transfer",
  "Paystack (online)",
  "Flutterwave (online)",
] as const;

function isOnline(method: string): method is "Paystack (online)" | "Flutterwave (online)" {
  return method === "Paystack (online)" || method === "Flutterwave (online)";
}

function CheckoutContent() {
  const { items, total, clear } = useCart();
  const { customer } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  // Saved delivery addresses, for signed-in customers — the default
  // is offered first (see Settings), and picking one fills the form.
  // Null means a new address typed in by hand.
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [status, setStatus] = useState<
    "idle" | "sending" | "verifying" | "done" | "error"
  >("idle");
  const [orderId, setOrderId] = useState("");
  const [orderTotal, setOrderTotal] = useState(0);
  const [paidOnline, setPaidOnline] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  const verifyRan = useRef(false);
  const prefilled = useRef(false);

  // Signed in? Prefill the form from the account — once only, so an
  // edit the customer makes is never overwritten. Guests see a blank
  // form, exactly as before.
  useEffect(() => {
    if (customer && !prefilled.current) {
      prefilled.current = true;
      setName((v) => v || customer.name);
      setEmail((v) => v || customer.email);
      setPhone((v) => v || customer.phone || "");
    }
  }, [customer]);

  // Load saved addresses and offer the default first. Only the
  // address line is filled automatically — name and phone already
  // come from the account, and an edit the customer made is never
  // overwritten.
  useEffect(() => {
    if (!customer) return;
    void fetchMyAddresses()
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (!def) return;
        setSelectedAddress(def.id);
        setAddress((v) =>
          v || [def.address, def.city].filter(Boolean).join(", "),
        );
      })
      .catch(() => setAddresses([]));
  }, [customer]);

  // Picking a saved address is an explicit choice, so it fills name,
  // phone and address from that address.
  function chooseAddress(addr: SavedAddress) {
    setSelectedAddress(addr.id);
    setName(addr.name);
    setPhone(addr.phone || "");
    setAddress([addr.address, addr.city].filter(Boolean).join(", "));
  }

  // The provider redirects back here after payment:
  // /checkout?provider=paystack|flutterwave&reference=…&transaction_id=…
  // (Flutterwave also sends transaction_id.) Verify with the backend
  // before showing any success — an unverified return is never an order.
  useEffect(() => {
    const provider = searchParams.get("provider");
    const reference = searchParams.get("reference");
    if (
      verifyRan.current ||
      !reference ||
      (provider !== "paystack" && provider !== "flutterwave")
    ) {
      return;
    }
    verifyRan.current = true;
    setStatus("verifying");
    setError("");
    const transactionId = searchParams.get("transaction_id") ?? undefined;
    void verifyPayment(provider as PaymentProvider, {
      reference,
      transaction_id: transactionId,
    })
      .then((result) => {
        // Drop the payment params so a refresh does not re-verify.
        router.replace("/checkout");
        if (result.paid && result.order) {
          setName(result.order.customer.name);
          setPhone(result.order.customer.phone);
          setPaymentMethod(result.order.paymentMethod);
          setOrderId(result.order.id);
          setOrderTotal(result.order.total);
          setPaidOnline(true);
          setStatus("done");
          toast.success("Payment confirmed — your order is placed.");
          clear();
        } else {
          const message =
            result.message ??
            "The payment could not be confirmed — no money was taken for this order. Please try again or choose another payment method.";
          setError(message);
          toast.error(message);
          setStatus("error");
        }
      })
      .catch((err: Error) => {
        router.replace("/checkout");
        setError(err.message);
        toast.error(err.message);
        setStatus("error");
      });
    // Run once on mount for the provider's return; the ref guards re-runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (isOnline(paymentMethod) && !email.trim()) {
      setError(
        "An email address is required for online payment — the provider sends your receipt there.",
      );
      setStatus("error");
      return;
    }
    await placeOrder();
  }

  // Creates the order for the two manual methods. Bank transfer goes
  // to its own page for the transfer steps — the checkout page no
  // longer mixes "order placed" with the narration input. Pay on
  // delivery lands on the "Order placed" screen below.
  async function placeOrder() {
    setStatus("sending");
    setError("");
    try {
      if (isOnline(paymentMethod)) {
        const provider: PaymentProvider =
          paymentMethod === "Paystack (online)" ? "paystack" : "flutterwave";
        // The server re-prices the cart from its own catalogue — only ids
        // and quantities are sent, never the total. The customer token
        // links the order to the signed-in account; guests send none.
        const init = await initializePayment(
          provider,
          {
            customer: { name, phone, email, address },
            items: items.map(({ product, qty }) => ({
              id: product.id,
              qty,
            })),
          },
          getCustomerToken() ?? undefined,
        );
        // The order already exists on the server as unpaid; the cart is
        // cleared only after the provider confirms the payment on return.
        window.location.href = init.authorization_url;
        return;
      }
      const order = await createOrder(
        {
          customer: { name, phone, email: email || undefined, address },
          items: items.map(({ product, qty }) => ({
            id: product.id,
            name: product.name,
            price: product.price,
            qty,
          })),
          paymentMethod,
        },
        getCustomerToken() ?? undefined,
      );
      clear();
      if (paymentMethod === "Bank transfer") {
        if (order.accessToken) {
          localStorage.setItem(`centriclabs-order-token:${order.id}`, order.accessToken);
        }
        router.push(
          `/checkout/bank-transfer?order=${encodeURIComponent(order.id)}${order.accessToken ? `&token=${encodeURIComponent(order.accessToken)}` : ""}`,
        );
        return;
      }
      setOrderId(order.id);
      setOrderTotal(order.total);
      setStatus("done");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not place the order.";
      setError(message);
      toast.error(message);
      setStatus("error");
    }
  }

  if (status === "verifying") {
    return (
      <div className="mx-auto max-w-2xl animate-fade-in px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-extrabold">
          Confirming your payment…
        </h1>
        <p className="mt-3 leading-7 text-slate">
          We are checking with the payment provider — this takes a moment.
          Please do not close this page.
        </p>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div className="mx-auto max-w-2xl animate-fade-in px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-extrabold">Order placed</h1>
        <p className="mt-3 leading-7 text-slate">
          Thanks, {name}. Your order reference is{" "}
          <span className="font-mono font-semibold text-ink">{orderId}</span>.
          Centric Labs will call {phone} to confirm delivery.
        </p>
        <p className="mt-2 text-sm text-slate">
          Payment method: {paymentMethod}.{" "}
          {paidOnline
            ? "Your online payment was confirmed."
            : "Keep your order reference safe."}
        </p>

        <Link
          href="/shop"
          className="mt-8 inline-block rounded-full bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink/90"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-extrabold">Nothing to check out</h1>
        <p className="mt-2 text-slate">Your cart is empty.</p>
        <Link
          href="/shop"
          className="mt-6 inline-block rounded-full bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink/90"
        >
          Go to shop
        </Link>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10";
  const deliveryFee = 0; // placeholder — delivery pricing to be added later
  const online = isOnline(paymentMethod);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-sm text-slate">
        {items.length} item{items.length === 1 ? "" : "s"} · {formatNGN(total)}
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">Checkout</h1>
      {customer ? (
        <p className="mt-2 text-sm text-slate">
          Signed in as <span className="font-semibold text-ink">{customer.name}</span> —
          this order will show in{" "}
          <Link href="/account" className="font-semibold text-copper hover:underline">
            your account
          </Link>
          .
        </p>
      ) : (
        <p className="mt-2 text-sm text-slate">
          <Link href="/auth/login" className="font-semibold text-copper hover:underline">
            Sign in
          </Link>{" "}
          to track this order in your account — or check out as a guest below.
        </p>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-5">
        <form onSubmit={submit} className="grid gap-4 lg:col-span-3">
          <label className="text-sm font-semibold">
            Full name
            <input value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} mt-1`} required placeholder="e.g. Adaeze Okafor" />
          </label>
          <label className="text-sm font-semibold">
            Phone / WhatsApp
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={`${inputCls} mt-1`} required placeholder="e.g. 0803 000 0000" />
          </label>
          <label className="text-sm font-semibold">
            Email {online ? "(required for online payment)" : "(optional)"}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputCls} mt-1`}
              required={online}
              placeholder="you@example.com"
            />
          </label>
          {addresses.length > 0 && (
            <fieldset>
              <legend className="text-sm font-semibold">
                Saved addresses
              </legend>
              <div className="mt-2 space-y-2">
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm font-semibold transition ${
                      selectedAddress === a.id
                        ? "border-copper bg-copper/[0.04] ring-2 ring-copper/15"
                        : "border-line bg-surface hover:border-ink/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="delivery-address"
                      checked={selectedAddress === a.id}
                      onChange={() => chooseAddress(a)}
                      className="mt-0.5 accent-copper"
                    />
                    <span>
                      <span className="block">
                        {a.label}
                        {a.isDefault && (
                          <span className="ml-2 rounded-full bg-copper/10 px-2 py-0.5 text-[11px] font-bold text-copper">
                            Default
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs font-normal leading-5 text-slate">
                        {a.name}
                        {a.phone ? ` · ${a.phone}` : ""} ·{" "}
                        {[a.address, a.city].filter(Boolean).join(", ")}
                      </span>
                    </span>
                  </label>
                ))}
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-semibold transition ${
                    selectedAddress === null
                      ? "border-copper bg-copper/[0.04] ring-2 ring-copper/15"
                      : "border-line bg-surface hover:border-ink/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="delivery-address"
                    checked={selectedAddress === null}
                    onChange={() => setSelectedAddress(null)}
                    className="accent-copper"
                  />
                  Enter a new address
                </label>
              </div>
            </fieldset>
          )}
          <label className="text-sm font-semibold">
            Delivery address
            <textarea value={address} onChange={(e) => setAddress(e.target.value)} className={`${inputCls} mt-1 min-h-20`} required placeholder="House no, street, area, city, state" />
          </label>

          <fieldset>
            <legend className="text-sm font-semibold">Payment method</legend>
            <div className="mt-2 space-y-2">
              {PAYMENT_METHODS.map((method) => (
                <label
                  key={method}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-semibold transition ${
                    paymentMethod === method
                      ? "border-copper bg-copper/[0.04] ring-2 ring-copper/15"
                      : "border-line bg-surface hover:border-ink/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={method}
                    checked={paymentMethod === method}
                    onChange={() => setPaymentMethod(method)}
                    className="accent-copper"
                  />
                  {method}
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs leading-5 text-slate">
              Online payment takes you to Paystack or Flutterwave to pay
              securely, then back here — your order is only confirmed once
              the payment is verified. Pay on delivery or bank transfer need
              no redirect.
            </p>
          </fieldset>

          {status === "error" && (
            <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>
          )}
          <button
            type="submit"
            disabled={status === "sending"}
            className="rounded-full bg-copper px-6 py-3 font-semibold text-white transition hover:bg-copper/90 disabled:opacity-50"
          >
            {status === "sending"
              ? online
                ? "Starting secure payment…"
                : "Placing order…"
              : online
                ? `Continue to payment — ${formatNGN(total + deliveryFee)}`
                : `Place order — ${formatNGN(total + deliveryFee)}`}
          </button>
          {status === "error" && online && (
            <p className="text-sm text-slate">
              Your cart is still saved — pick a payment method above and try
              again.
            </p>
          )}
        </form>

        <aside className="order-first lg:order-none lg:col-span-2">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="font-display font-extrabold">Order summary</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {items.map(({ product, qty }) => (
                <li key={product.id} className="flex justify-between gap-3">
                  <span>
                    {product.name} × {qty}
                  </span>
                  <span className="font-semibold">{formatNGN(product.price * qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
              <p className="flex justify-between">
                <span>Delivery</span>
                <span className="font-semibold">To be confirmed</span>
              </p>
              <p className="flex items-center justify-between text-base">
                <span className="font-bold">Total</span>
                <span className="font-display text-xl font-extrabold">{formatNGN(total)}</span>
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

// useSearchParams() needs a Suspense boundary in the App Router, or the
// production build fails.
export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
          <p className="text-slate">Loading checkout…</p>
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
