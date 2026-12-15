"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useToast } from "@/context/ToastContext";
import {
  fetchOrder,
  getCustomerToken,
  type CustomerOrder,
} from "@/lib/auth";
import {
  claimTransfer,
  fetchPublicConfig,
  formatNGN,
  type PublicConfig,
} from "@/lib/api";

// The bank-transfer steps live here, on their own page — not on the
// checkout page. The order is placed first, then the buyer lands here
// to see the account, the narration (their order reference) and the
// "I have transferred" step, all in one place. The same page is
// reachable later from My Account, and from the order email, so a
// buyer who closes the tab can still come back and complete payment.
function BankTransferContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order") ?? "";
  const orderToken =
    searchParams.get("token") ??
    (typeof window !== "undefined" && orderId
      ? localStorage.getItem(`centriclabs-order-token:${orderId}`) ?? undefined
      : undefined);
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [transferRef, setTransferRef] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [transferClaimed, setTransferClaimed] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!orderId) {
      setError(
        "No order reference in the link — open this page from your order confirmation or your account.",
      );
      setLoading(false);
      return;
    }
    void fetchOrder(orderId, orderToken)
      .then((o) => {
        setOrder(o);
        setTransferClaimed(Boolean(o.transferClaimedAt));
      })
      .catch(() =>
        setError("We could not find that order. Check the reference and try again."),
      )
      .finally(() => setLoading(false));
    void fetchPublicConfig()
      .then(setConfig)
      .catch(() => setConfig(null));
  }, [orderId, orderToken]);

  function copy(text: string, label: string) {
    void navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success(`${label} copied`))
      .catch(() => toast.error("Could not copy — long-press to copy it."));
  }

  // The buyer tells the store the money was sent. The order stays
  // pending until the admin marks it paid — this only records the claim.
  async function claim() {
    if (!order) return;
    setClaiming(true);
    try {
      await claimTransfer(
        order.id,
        { reference: transferRef.trim() || undefined },
        getCustomerToken() ?? undefined,
        orderToken,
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

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <p className="text-slate">Loading your order…</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-extrabold">Order not found</h1>
        <p className="mt-3 leading-7 text-slate">{error}</p>
        <Link
          href="/shop"
          className="mt-8 inline-block rounded-full bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink/90"
        >
          Go to shop
        </Link>
      </div>
    );
  }

  const isBankTransfer = order.paymentMethod === "Bank transfer";
  const isPaid = order.paymentStatus === "paid";
  const isCancelled = order.status === "cancelled";
  // The order is only placed once the transfer is claimed — until then
  // this page says so, instead of "Order placed" for an order that is
  // still waiting for money.
  const awaitingTransfer =
    isBankTransfer && !isPaid && !isCancelled && !transferClaimed;

  return (
    <div className="mx-auto max-w-2xl animate-fade-in px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold">
        {isCancelled
          ? "Order cancelled"
          : awaitingTransfer
            ? "Complete your transfer"
            : "Order placed"}
      </h1>
      <p className="mt-3 leading-7 text-slate">
        {awaitingTransfer ? (
          <>
            Your order{" "}
            <span className="font-mono font-semibold text-ink">
              {order.id}
            </span>{" "}
            is waiting for your transfer. Transfer the total below using
            your order reference as the narration, then tap "I have
            transferred" — that places your order, and Centric Labs will
            call {order.customer.phone} to confirm delivery.
          </>
        ) : (
          <>
            Thanks, {order.customer.name}. Your order reference is{" "}
            <span className="font-mono font-semibold text-ink">
              {order.id}
            </span>
            . Centric Labs will call {order.customer.phone} to confirm
            delivery.
          </>
        )}
      </p>

      <div className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <h2 className="font-display font-extrabold">Order summary</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {order.items.map((it) => (
            <li key={it.id} className="flex justify-between gap-3">
              <span>
                {it.name} × {it.qty}
              </span>
              <span className="font-semibold">{formatNGN(it.price * it.qty)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-center justify-between border-t border-line pt-3 text-base">
          <span className="font-bold">Total</span>
          <span className="font-display text-xl font-extrabold">
            {formatNGN(order.total)}
          </span>
        </p>
      </div>

      {isPaid ? (
        <p className="mt-6 rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-800">
          Payment confirmed — thanks, this order is paid. We will call you
          to confirm delivery.
        </p>
      ) : isCancelled ? (
        <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
          This order was cancelled — no transfer is needed. Place a new
          order if you still want these items.
        </p>
      ) : !isBankTransfer ? (
        <p className="mt-6 rounded-xl bg-mist p-4 text-sm leading-6 text-slate">
          This order is {order.paymentMethod.toLowerCase()} — there is no
          bank transfer to complete.
        </p>
      ) : (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-6 text-left shadow-sm">
          <h2 className="font-display text-xl font-extrabold">
            Pay by bank transfer
          </h2>
          {config?.bank.configured ? (
            <>
              <p className="mt-2 text-sm leading-6 text-slate">
                Transfer{" "}
                <span className="font-bold text-ink">
                  {formatNGN(order.total)}
                </span>{" "}
                to this account, using your order reference{" "}
                <span className="font-mono font-semibold text-ink">
                  {order.id}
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
                  <dt className="font-semibold text-slate">Account name</dt>
                  <dd className="font-bold">{config.bank.accountName}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="font-semibold text-slate">
                    Narration
                  </dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-mono font-bold">{order.id}</span>
                    <button
                      type="button"
                      onClick={() => copy(order.id, "Order reference")}
                      className="rounded-full border border-line px-3 py-1 text-xs font-semibold transition hover:border-ink"
                    >
                      Copy
                    </button>
                  </dd>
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
                {order.id}
              </span>{" "}
              safe.
            </p>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/shop"
          className="rounded-full bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink/90"
        >
          Continue shopping
        </Link>
        <Link
          href="/account"
          className="rounded-full border border-line bg-surface px-6 py-3 font-semibold transition hover:border-ink"
        >
          View my orders
        </Link>
      </div>
    </div>
  );
}

// useSearchParams() needs a Suspense boundary in the App Router, or the
// production build fails.
export default function BankTransferPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
          <p className="text-slate">Loading your order…</p>
        </div>
      }
    >
      <BankTransferContent />
    </Suspense>
  );
}
