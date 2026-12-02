"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { resendCode } from "@/lib/auth";
import { useToast } from "@/context/ToastContext";

const inputCls =
  "w-full rounded-lg border border-line bg-surface px-4 py-3 text-center text-lg font-bold tracking-[0.5em] outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10";

const RESEND_WAIT_SECONDS = 60;

interface VerificationCodeFormProps {
  email: string;
  purpose: "signup" | "password-reset";
  // Shown above the form — e.g. "We sent a 6-digit code to …".
  intro: string;
  submitLabel: string;
  // Extra fields rendered between the code input and the submit
  // button (the reset flow's new-password inputs). The parent reads
  // them itself; onSubmit only receives the code.
  extraFields?: ReactNode;
  // Called with the 6-digit code. Resolves on success (the parent
  // navigates); rejects with the error to show on failure.
  onSubmit: (code: string) => Promise<void>;
}

// One code-entry step, shared by signup verification, the login
// "not verified yet" step, and the forgot-password reset. Owns the
// code input, the resend button + 60-second countdown, and the error
// display — the parent only decides what a correct code does.
export default function VerificationCodeForm({
  email,
  purpose,
  intro,
  submitLabel,
  extraFields,
  onSubmit,
}: VerificationCodeFormProps) {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [resendIn, setResendIn] = useState(RESEND_WAIT_SECONDS);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (code.length !== 6) {
      setError("Enter the 6-digit code.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSubmit(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify the code.");
    } finally {
      setSaving(false);
    }
  }

  async function resend() {
    if (resendIn > 0 || resending) return;
    setResending(true);
    setError("");
    try {
      const result = await resendCode({ email, purpose });
      if (!result.emailSent) {
        setError("We could not send the code — try again in a moment.");
        return;
      }
      toast("A new code was sent — check your email.", "success");
      setResendIn(RESEND_WAIT_SECONDS);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not resend the code.",
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-6 shadow-sm"
    >
      <p className="text-sm leading-6 text-slate">{intro}</p>
      <label className="text-sm font-semibold">
        6-digit code
        <input
          value={code}
          onChange={(e) =>
            setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          className={`${inputCls} mt-1`}
          required
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="••••••"
          maxLength={6}
        />
      </label>
      <p className="-mt-2 text-xs leading-5 text-slate">
        The code expires in 10 minutes. Wrong codes only get 5 tries —
        after that, request a new one.
      </p>
      {extraFields}
      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-copper px-6 py-3 font-semibold text-white transition hover:bg-copper/90 disabled:opacity-50"
      >
        {saving ? "Checking…" : submitLabel}
      </button>
      <p className="text-center text-sm text-slate">
        Didn&apos;t get the code?{" "}
        <button
          type="button"
          onClick={() => void resend()}
          disabled={resendIn > 0 || resending}
          className="font-semibold text-copper hover:underline disabled:opacity-50 disabled:hover:no-underline"
        >
          {resending
            ? "Sending…"
            : resendIn > 0
              ? `Resend code in ${resendIn}s`
              : "Resend code"}
        </button>
      </p>
    </form>
  );
}
