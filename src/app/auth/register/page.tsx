"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import PasswordInput from "@/components/PasswordInput";
import VerificationCodeForm from "@/components/VerificationCodeForm";

const inputCls =
  "w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10";

export default function RegisterPage() {
  const { register, verifyEmail } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [step, setStep] = useState<"details" | "code">("details");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeMessage, setCodeMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitDetails(e: FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
      // The account now exists but is UNVERIFIED — no token was
      // issued. The code step is what verifies it.
      setCodeMessage(result.message);
      setStep("code");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create your account.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitCode(code: string) {
    await verifyEmail(email.trim(), code);
    toast("Welcome to Centric Labs — your email is verified.", "success");
    router.push("/account");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        {step === "details" ? "Create your account" : "Check your email"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate">
        {step === "details"
          ? "One account for your orders — track them here and check out faster. You can still order as a guest if you prefer."
          : "Your account is created, but it is not verified yet. Enter the 6-digit code we sent you — that is what verifies it."}
      </p>

      {step === "details" ? (
        <form
          onSubmit={submitDetails}
          className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-6 shadow-sm"
        >
          <label className="text-sm font-semibold">
            Full name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${inputCls} mt-1`}
              required
              placeholder="e.g. Adaeze Okafor"
              autoComplete="name"
            />
          </label>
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
            Phone / WhatsApp (optional)
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={`${inputCls} mt-1`}
              placeholder="e.g. 0803 000 0000"
              autoComplete="tel"
            />
          </label>
          <label className="text-sm font-semibold">
            Password (at least 8 characters)
            <PasswordInput
              value={password}
              onChange={setPassword}
              className={inputCls}
              required
              minLength={8}
              placeholder="Choose a password"
              autoComplete="new-password"
            />
          </label>
          <label className="text-sm font-semibold">
            Confirm password
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              className={inputCls}
              required
              minLength={8}
              placeholder="Type your password again"
              autoComplete="new-password"
            />
          </label>
          {confirmPassword && password !== confirmPassword && (
            <p className="text-sm font-semibold text-red-700">
              Passwords do not match.
            </p>
          )}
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
            {saving ? "Creating your account…" : "Create account"}
          </button>
        </form>
      ) : (
        <VerificationCodeForm
          email={email.trim()}
          purpose="signup"
          intro={codeMessage}
          submitLabel="Verify my email"
          onSubmit={submitCode}
        />
      )}

      <p className="mt-4 text-center text-sm text-slate">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-semibold text-copper hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
