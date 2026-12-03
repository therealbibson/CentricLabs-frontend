"use client";

type QtyStepperProps = {
  /** Current quantity shown between the buttons. */
  qty: number;
  onDecrease: () => void;
  onIncrease: () => void;
  /** e.g. at 1 on a product page (nothing to decrease to). */
  decreaseDisabled?: boolean;
  /** e.g. at available stock. */
  increaseDisabled?: boolean;
  /** Product name, used in the buttons' accessible labels. */
  itemName?: string;
};

/**
 * Quantity stepper — minus / number / plus — used wherever a quantity is
 * edited (product page, cart) so the two stay identical. The caller owns
 * the rules: what decrease/increase do, and when each button is disabled.
 * On the cart, decreasing from 1 removes the item (the cart's setQty
 * drops it at 0); on a product page, decrease is disabled at 1.
 */
export default function QtyStepper({
  qty,
  onDecrease,
  onIncrease,
  decreaseDisabled = false,
  increaseDisabled = false,
  itemName,
}: QtyStepperProps) {
  const name = itemName ? ` of ${itemName}` : "";
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold">Qty</span>
      <div className="flex items-center rounded-lg border border-line bg-surface">
        <button
          type="button"
          aria-label={`Decrease quantity${name}`}
          disabled={decreaseDisabled}
          onClick={onDecrease}
          className="flex h-10 w-10 items-center justify-center rounded-l-lg text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
        <span className="w-8 text-center text-sm font-bold" aria-live="polite">
          {qty}
        </span>
        <button
          type="button"
          aria-label={`Increase quantity${name}`}
          disabled={increaseDisabled}
          onClick={onIncrease}
          className="flex h-10 w-10 items-center justify-center rounded-r-lg text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
        </button>
      </div>
    </div>
  );
}
