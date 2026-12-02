"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { forgotPassword, resetPassword } from "@/lib/auth";
import { useToast } from "@/context/ToastContext";
import VerificationCodeForm from "@/components/VerificationCodeForm";

const inputCls =
  "w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [step, setStep] = useState<"email" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeMessage, setCodeMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitEmail(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      // The answer is the same whether or not the email is
      // registered — only a registered email actually gets a code.
      const result = await forgotPassword({ email: email.trim() });
      setCodeMessage(result.message);
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send the code.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitReset(code: string) {
    if (newPassword.length < 8) {
      throw new Error("Your new password must be at least 8 characters.");
    }
    if (newPassword !== confirmPassword) {
      throw new Error("The new passwords do not match.");
    }
    await resetPassword({
      email: email.trim(),
      code,
      newPassword,
    });
    toast("Your password was changed — sign in with it.", "success");
    setStep("done");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        {step === "email"
          ? "Forgot password?"
          : step === "reset"
            ? "Reset your password"
            : "Password changed"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate">
        {step === "email"
          ? "Enter the email on your account and we will send a 6-digit code to reset your password."
          : step === "reset"
            ? "Enter the code we sent you, then choose a new password."
            : "Your password is changed. Sign in with your new password."}
      </p>

      {step === "email" && (
        <form
          onSubmit={submitEmail}
          className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-6 shadow-sm"
        >
          <label className="text-sm font-semibold">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputCls} mt-1`}
              required
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>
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
            {saving ? "Sending code…" : "Send reset code"}
          </button>
        </form>
      )}

      {step === "reset" && (
        <VerificationCodeForm
          email={email.trim()}
          purpose="password-reset"
          intro={codeMessage}
          submitLabel="Reset password"
          onSubmit={submitReset}
          extraFields={
            <>
              <label className="text-sm font-semibold">
                New password (at least 8 characters)
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10"
                  required
                  minLength={8}
                  placeholder="Choose a new password"
                  autoComplete="new-password"
                />
              </label>
              <label className="text-sm font-semibold">
                Confirm new password
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10"
                  required
                  minLength={8}
                  placeholder="Repeat the new password"
                  autoComplete="new-password"
                />
              </label>
            </>
          }
        />
      )}

      {step === "done" && (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-6 text-center shadow-sm">
          <p className="text-sm leading-6 text-slate">
            Done — your password is changed and your account is verified.
          </p>
          <button
            type="button"
            onClick={() => router.push("/auth/login")}
            className="mt-4 rounded-full bg-copper px-6 py-3 font-semibold text-white transition hover:bg-copper/90"
          >
            Sign in
          </button>
        </div>
      )}

      <p className="mt-4 text-center text-sm text-slate">
        Remembered it?{" "}
        <Link href="/auth/login" className="font-semibold text-copper hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
