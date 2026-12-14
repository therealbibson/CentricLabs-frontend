"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface FilterSheetProps {
  /** Label on the mobile trigger button, e.g. "Filters". */
  label?: string;
  /** How many sort/filter controls are off their default — shown as a
      copper badge on the trigger so the active state is visible at a
      glance on mobile. */
  activeCount: number;
  /** Number of rows the current filters leave — shown on the sheet's
      primary button ("Show 12 products"). */
  resultCount: number;
  /** Noun for the result button, e.g. "products", "orders". */
  resultNoun: string;
  /** Reset every control to its default. Only rendered when
      activeCount > 0. */
  onClear: () => void;
  /** The sort/filter controls (label-wrapped selects). Rendered inline
      on desktop and inside the bottom sheet on mobile — same state,
      same handlers, no logic duplicated. */
  children: ReactNode;
}

/**
 * Mobile filter bottom sheet, shared by every admin list page.
 *
 * Mobile (<md): the controls collapse behind one full-width "Filters"
 * button (44px+ tall, with a copper badge when anything is active).
 * Tapping it opens a bottom sheet with the same controls stacked
 * full-width, a "Clear all" reset, and a "Show N results" button that
 * closes it. Escape, the backdrop, and the close button all dismiss
 * it; focus returns to the trigger.
 *
 * Desktop (md+): the trigger and sheet are hidden and the children
 * render inline in the page's filter row, exactly as before.
 */
export default function FilterSheet({
  label = "Filters",
  activeCount,
  resultCount,
  resultNoun,
  onClear,
  children,
}: FilterSheetProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      triggerRef.current?.focus();
    };
  }, [open ]);

  return (
    <>
      {/* Mobile trigger — full width, 44px+ tall. */}
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="filter-sheet"
        onClick={() => setOpen(true)}
        className="flex min-h-11 w-full items-center justify-between rounded-lg border border-line bg-surface px-4 text-sm font-semibold shadow-sm md:hidden"
      >
        <span className="flex items-center gap-2">
          {label}
          {activeCount > 0 && (
            <span className="rounded-full bg-copper px-2 py-0.5 text-xs font-bold text-white">
              {activeCount} active
            </span>
          )}
        </span>
        <span aria-hidden="true" className="text-slate">
          ▾
        </span>
      </button>

      {/* Desktop: children join the page's filter row as flex items. */}
      <div className="hidden md:contents">{children}</div>

      {/* Mobile bottom sheet. */}
      {open && (
        <div
          id="filter-sheet"
          role="dialog"
          aria-modal="true"
          aria-label={label}
          className="fixed inset-0 z-50 md:hidden"
        >
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setOpen(false)}
            className="absolute inset-0 animate-fade-in cursor-default bg-ink/40"
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] animate-sheet-up touch-pan-y overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">{label}</h2>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close filters"
                onClick={() => setOpen(false)}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-surface text-lg font-semibold text-slate"
              >
                ×
              </button>
            </div>
            <div className="mt-4 grid gap-4">{children}</div>
            <div className="mt-5 flex gap-3">
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setOpen(false);
                  }}
                  className="min-h-11 rounded-lg border border-line bg-surface px-5 text-sm font-semibold hover:border-ink"
                >
                  Clear all
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-11 flex-1 rounded-lg bg-ink px-5 text-sm font-semibold text-white"
              >
                Show {resultCount} {resultNoun}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
