"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";

const inputCls =
  "w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
      router.push("/account");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create your account.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        Create your account
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate">
        One account for your orders — track them here and check out faster.
        You can still order as a guest if you prefer.
      </p>
      <form
        onSubmit={submit}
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
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputCls} mt-1`}
            required
            minLength={8}
            placeholder="Choose a password"
            autoComplete="new-password"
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
          {saving ? "Creating your account…" : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-semibold text-copper hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
