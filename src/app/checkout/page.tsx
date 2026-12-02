"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { getCustomerToken } from "@/lib/auth";
import {
  claimTransfer,
  createOrder,
  fetchPublicConfig,
  formatNGN,
  initializePayment,
  verifyPayment,
  type PaymentProvider,
  type PublicConfig,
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
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [status, setStatus] = useState<
    "idle" | "sending" | "verifying" | "done" | "error"
  >("idle");
  const [orderId, setOrderId] = useState("");
  const [orderTotal, setOrderTotal] = useState(0);
  const [paidOnline, setPaidOnline] = useState(false);
  const [error, setError] = useState("");
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [transferRef, setTransferRef] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [transferClaimed, setTransferClaimed] = useState(false);
  const toast = useToast();
  const verifyRan = useRef(false);
  const prefilled = useRef(false);

  // Public store config — the bank account a transfer goes to. Loaded
  // once; a failed load just means the details box falls back to the
  // "coming soon" note instead of blocking checkout.
  useEffect(() => {
    void fetchPublicConfig()
      .then(setConfig)
      .catch(() => setConfig(null));
  }, []);

  function copy(text: string, label: string) {
    void navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success(`${label} copied`))
      .catch(() => toast.error("Could not copy — long-press to copy it."));
  }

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
      setOrderId(order.id);
      setOrderTotal(order.total);
      setStatus("done");
      clear();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not place the order.";
      setError(message);
      toast.error(message);
      setStatus("error");
    }
  }

  // Bank transfer: the buyer tells the store the money was sent. The
  // order stays pending until the admin marks it paid — this only
  // records the claim.
  async function claim() {
    setClaiming(true);
    try {
      await claimTransfer(
        orderId,
        { reference: transferRef.trim() || undefined },
        getCustomerToken() ?? undefined,
      );
      setTransferClaimed(true);
      toast.success("Transfer noted — we will confirm it once it arrives.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not record the transfer.",
      );
    } finally {
      setClaiming(false);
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
    const bankTransfer = paymentMethod === "Bank transfer" && !paidOnline;
    return (
      <div className="mx-auto max-w-2xl animate-fade-in px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-extrabold">Order placed</h1>
        <p className="mt-3 leading-7 text-slate">
          Thanks, {name}. Your order reference is{" "}
          <span className="font-mono font-semibold text-ink">{orderId}</span>.
          CentricLabs will call {phone} to confirm delivery.
        </p>
        <p className="mt-2 text-sm text-slate">
          Payment method: {paymentMethod}.{" "}
          {paidOnline
            ? "Your online payment was confirmed."
            : "Keep your order reference safe."}
        </p>

        {bankTransfer && (
          <div className="mt-8 rounded-2xl border border-line bg-surface p-6 text-left shadow-sm">
            <h2 className="font-display text-xl font-extrabold">
              Pay by bank transfer
            </h2>
            {config?.bank.configured ? (
              <>
                <p className="mt-2 text-sm leading-6 text-slate">
                  Transfer{" "}
                  <span className="font-bold text-ink">
                    {formatNGN(orderTotal)}
                  </span>{" "}
                  to this account, using your order reference{" "}
                  <span className="font-mono font-semibold text-ink">
                    {orderId}
                  </span>{" "}
                  as the narration so we can match it.
                </p>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-semibold text-slate">Bank</dt>
                    <dd className="font-bold">{config.bank.name}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-semibold text-slate">
                      Account number
                    </dt>
                    <dd className="flex items-center gap-2">
                      <span className="font-mono font-bold">
                        {config.bank.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copy(config.bank.accountNumber, "Account number")
                        }
                        className="rounded-full border border-line px-3 py-1 text-xs font-semibold transition hover:border-ink"
                      >
                        Copy
                      </button>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-semibold text-slate">
                      Account name
                    </dt>
                    <dd className="font-bold">{config.bank.accountName}</dd>
                  </div>
                </dl>
                {transferClaimed ? (
                  <p className="mt-5 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">
                    Transfer noted — we will confirm it once the money
                    arrives, and you will get a notification.
                  </p>
                ) : (
                  <div className="mt-5">
                    <label className="text-sm font-semibold">
                      Your transfer reference (optional)
                      <input
                        value={transferRef}
                        onChange={(e) => setTransferRef(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10"
                        placeholder="e.g. the narration you used"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={claiming}
                      onClick={() => void claim()}
                      className="mt-3 w-full rounded-full bg-copper px-6 py-3 font-semibold text-white transition hover:bg-copper/90 disabled:opacity-50"
                    >
                      {claiming ? "Recording…" : "I have transferred"}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="mt-2 text-sm leading-6 text-slate">
                Bank details are coming soon — the store will contact you
                with the account to pay into. Keep your order reference{" "}
                <span className="font-mono font-semibold text-ink">
                  {orderId}
                </span>{" "}
                safe.
              </p>
            )}
          </div>
        )}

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

          {paymentMethod === "Bank transfer" && (
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <h2 className="font-display font-extrabold">
                Pay by bank transfer
              </h2>
              {config?.bank.configured ? (
                <>
                  <p className="mt-1 text-sm leading-6 text-slate">
                    After placing your order you will transfer{" "}
                    <span className="font-bold text-ink">
                      {formatNGN(total + deliveryFee)}
                    </span>{" "}
                    to this account, using your order reference as the
                    narration.
                  </p>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="font-semibold text-slate">Bank</dt>
                      <dd className="font-bold">{config.bank.name}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="font-semibold text-slate">
                        Account number
                      </dt>
                      <dd className="flex items-center gap-2">
                        <span className="font-mono font-bold">
                          {config.bank.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copy(config.bank.accountNumber, "Account number")
                          }
                          className="rounded-full border border-line px-3 py-1 text-xs font-semibold transition hover:border-ink"
                        >
                          Copy
                        </button>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="font-semibold text-slate">
                        Account name
                      </dt>
                      <dd className="font-bold">{config.bank.accountName}</dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="mt-1 text-sm leading-6 text-slate">
                  Bank details are coming soon — place your order and the
                  store will contact you with the account to pay into.
                </p>
              )}
            </div>
          )}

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

        <aside className="lg:col-span-2">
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
