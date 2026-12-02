"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { errorCode } from "@/lib/auth";
import PasswordInput from "@/components/PasswordInput";
import VerificationCodeForm from "@/components/VerificationCodeForm";

const inputCls =
  "w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10";

export default function LoginPage() {
  const { login, verifyEmail } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [step, setStep] = useState<"login" | "code">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await login(email.trim(), password);
      router.push("/account");
    } catch (err) {
      // Unverified account: the password was right, the email is not
      // verified yet — show the code step instead of a dead error.
      if (errorCode(err) === "EMAIL_NOT_VERIFIED") {
        setStep("code");
        setError("");
      } else {
        setError(err instanceof Error ? err.message : "Could not sign you in.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function submitCode(code: string) {
    await verifyEmail(email.trim(), code);
    toast("Welcome back — your email is verified.", "success");
    router.push("/account");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        {step === "login" ? "Sign in" : "Verify your email"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate">
        {step === "login"
          ? "Sign in to see your orders and check out faster next time."
          : "Your password was right, but this email is not verified yet. Enter the code we sent you to finish verifying it."}
      </p>

      {step === "login" ? (
        <form
          onSubmit={submit}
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
          <label className="text-sm font-semibold">
            Password
            <PasswordInput
              value={password}
              onChange={setPassword}
              className={inputCls}
              required
              placeholder="Your password"
              autoComplete="current-password"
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
            {saving ? "Signing you in…" : "Sign in"}
          </button>
          <p className="text-center text-sm">
            <Link
              href="/auth/forgot-password"
              className="font-semibold text-copper hover:underline"
            >
              Forgot password?
            </Link>
          </p>
        </form>
      ) : (
        <VerificationCodeForm
          email={email.trim()}
          purpose="signup"
          intro="We just sent a fresh 6-digit code to your email — enter it below to verify your account."
          submitLabel="Verify and sign in"
          onSubmit={submitCode}
        />
      )}

      <p className="mt-4 text-center text-sm text-slate">
        No account yet?{" "}
        <Link href="/auth/register" className="font-semibold text-copper hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
