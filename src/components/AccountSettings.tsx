"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  addMyAddress,
  changeMyPassword,
  closeMyAccount,
  deleteMyAddress,
  fetchMyAddresses,
  setCustomerToken,
  setDefaultMyAddress,
  updateMyAddress,
  updateMyProfile,
  type AddressInput,
  type SavedAddress,
} from "@/lib/auth";

const inputClass =
  "mt-1 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10";
const labelClass = "block text-sm font-semibold";
const primaryButton =
  "rounded-full bg-copper px-6 py-3 text-sm font-semibold text-white transition hover:bg-copper/90 disabled:opacity-50";
const ghostButton =
  "rounded-full border border-line px-5 py-2.5 text-sm font-semibold transition hover:border-ink disabled:opacity-50";

// Settings — everything a professional account page is supposed to
// have: edit your profile, change your password, keep delivery
// addresses, and close the account. Each card saves on its own, with
// its own success or error note.
//
// The open page lives in the URL (see app/account/page.tsx) — null
// means the menu list — so the phone back button steps back to the
// Settings menu instead of leaving the account.
export type SettingsPage = "profile" | "password" | "addresses" | "close";

export default function AccountSettings({
  page,
  onOpenPage,
}: {
  page: SettingsPage | null;
  onOpenPage: (page: SettingsPage | null) => void;
}) {
  const { customer, refresh, logout } = useAuth();
  const router = useRouter();

  // Profile
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  // Addresses
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [addrLoading, setAddrLoading] = useState(true);
  const [addrErr, setAddrErr] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressInput>({
    label: "",
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    address: "",
    city: "",
    isDefault: false,
  });
  const [formBusy, setFormBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Close account
  const [closing, setClosing] = useState(false);
  const [closePassword, setClosePassword] = useState("");
  const [closeBusy, setCloseBusy] = useState(false);
  const [closeErr, setCloseErr] = useState("");

  const menuItems: {
    id: SettingsPage;
    label: string;
    hint: string;
    badge?: string;
    danger?: boolean;
  }[] = [
    {
      id: "profile",
      label: "Profile settings",
      hint: "Your name and phone number",
    },
    {
      id: "password",
      label: "Change password",
      hint: "Keep your account secure",
    },
    {
      id: "addresses",
      label: "Delivery addresses",
      hint:
        addresses.length > 0
          ? `${addresses.length} saved`
          : "Save your home and office",
      badge: addresses.length > 0 ? String(addresses.length) : undefined,
    },
    {
      id: "close",
      label: "Close account",
      hint: "Delete your account",
      danger: true,
    },
  ];

  useEffect(() => {
    void fetchMyAddresses()
      .then(setAddresses)
      .catch((err: Error) => setAddrErr(err.message))
      .finally(() => setAddrLoading(false));
  }, []);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileErr("");
    setProfileMsg("");
    setProfileBusy(true);
    try {
      await updateMyProfile({ name: name.trim(), phone: phone.trim() });
      await refresh();
      setProfileMsg("Profile updated.");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setProfileBusy(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPwErr("");
    setPwMsg("");
    if (newPassword.length < 8) {
      setPwErr("Your new password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwErr("The new passwords do not match.");
      return;
    }
    setPwBusy(true);
    try {
      const { token } = await changeMyPassword({
        currentPassword,
        newPassword,
      });
      // Other sessions are signed out by the change — keep this one
      // alive with the fresh token the server returned.
      setCustomerToken(token);
      await refresh();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwMsg("Password changed — other devices are signed out.");
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setPwBusy(false);
    }
  }

  function openAddForm() {
    setEditingId(null);
    setForm({
      label: "",
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      address: "",
      city: "",
      isDefault: false,
    });
    setFormErr("");
    setShowForm(true);
  }

  function openEditForm(a: SavedAddress) {
    setEditingId(a.id);
    setForm({
      label: a.label,
      name: a.name,
      phone: a.phone ?? "",
      address: a.address,
      city: a.city ?? "",
      isDefault: a.isDefault,
    });
    setFormErr("");
    setShowForm(true);
  }

  async function saveAddress(e: FormEvent) {
    e.preventDefault();
    setFormErr("");
    setFormBusy(true);
    try {
      const list = editingId
        ? await updateMyAddress(editingId, {
            ...form,
            isDefault: undefined,
          })
        : await addMyAddress(form);
      setAddresses(list);
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setFormBusy(false);
    }
  }

  async function removeAddress(id: string) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setConfirmDeleteId(null);
    try {
      setAddresses(await deleteMyAddress(id));
    } catch (err) {
      setAddrErr(err instanceof Error ? err.message : "Could not delete.");
    }
  }

  async function makeDefault(id: string) {
    try {
      setAddresses(await setDefaultMyAddress(id));
    } catch (err) {
      setAddrErr(err instanceof Error ? err.message : "Could not save.");
    }
  }

  async function closeAccount(e: FormEvent) {
    e.preventDefault();
    setCloseErr("");
    setCloseBusy(true);
    try {
      await closeMyAccount({ password: closePassword });
      logout();
      router.push("/");
    } catch (err) {
      setCloseErr(err instanceof Error ? err.message : "Could not close.");
    } finally {
      setCloseBusy(false);
    }
  }

  return (
    <div>
      {page === null ? (
        <>
          <h2 className="font-display text-lg font-extrabold">Settings</h2>
          <p className="mt-1 text-sm text-slate">
            Your profile, password, delivery addresses and account.
          </p>
          <nav aria-label="Settings" className="mt-4 space-y-3">
            {menuItems.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onOpenPage(m.id)}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-5 py-4 text-left shadow-sm transition hover:border-ink/50"
              >
                <span>
                  <span
                    className={`block font-bold ${m.danger ? "text-red-700" : ""}`}
                  >
                    {m.label}
                  </span>
                  <span className="mt-0.5 block text-sm text-slate">
                    {m.hint}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {m.badge && (
                    <span className="rounded-full bg-mist px-2 py-0.5 text-[11px] font-bold text-slate">
                      {m.badge}
                    </span>
                  )}
                  <span aria-hidden="true" className="text-slate">
                    ›
                  </span>
                </span>
              </button>
            ))}
          </nav>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => onOpenPage(null)}
            className="mb-4 text-sm font-semibold text-slate transition hover:text-ink"
          >
            ← Settings
          </button>
          {page === "profile" && (
          <form
            onSubmit={(e) => void saveProfile(e)}
            className="rounded-2xl border border-line bg-surface p-6 shadow-sm"
          >
        <h3 className="font-display text-base font-extrabold">
          Profile settings
        </h3>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="settings-name" className={labelClass}>
              Full name
            </label>
            <input
              id="settings-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="settings-phone" className={labelClass}>
              Phone / WhatsApp
            </label>
            <input
              id="settings-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              inputMode="tel"
              className={inputClass}
            />
          </div>
          <div>
            <span className={labelClass}>Email</span>
            <p className="mt-1 rounded-lg border border-line bg-mist px-4 py-3 text-sm text-slate">
              {customer?.email}
            </p>
            <p className="mt-1 text-xs text-slate">
              Your email cannot be changed here — it is how we verify your
              account. Contact the store if it needs to change.
            </p>
          </div>
        </div>
        {profileMsg && (
          <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">
            {profileMsg}
          </p>
        )}
        {profileErr && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
            {profileErr}
          </p>
        )}
        <button
          type="submit"
          disabled={profileBusy}
          className={`${primaryButton} mt-4`}
        >
          {profileBusy ? "Saving…" : "Save profile"}
        </button>
          </form>
          )}
          {page === "password" && (
          <form
            onSubmit={(e) => void savePassword(e)}
            className="rounded-2xl border border-line bg-surface p-6 shadow-sm"
          >
        <h3 className="font-display text-base font-extrabold">
          Change password
        </h3>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="settings-current-password" className={labelClass}>
              Current password
            </label>
            <input
              id="settings-current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="settings-new-password" className={labelClass}>
              New password
            </label>
            <input
              id="settings-new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-slate">
              At least 8 characters.
            </p>
          </div>
          <div>
            <label
              htmlFor="settings-confirm-password"
              className={labelClass}
            >
              Confirm new password
            </label>
            <input
              id="settings-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>
        </div>
        {pwMsg && (
          <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">
            {pwMsg}
          </p>
        )}
        {pwErr && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
            {pwErr}
          </p>
        )}
        <button
          type="submit"
          disabled={pwBusy}
          className={`${primaryButton} mt-4`}
        >
          {pwBusy ? "Saving…" : "Change password"}
        </button>
          </form>
          )}
          {page === "addresses" && (
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-extrabold">
            Delivery addresses
          </h3>
          {!showForm && (
            <button
              type="button"
              onClick={openAddForm}
              className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink/90"
            >
              Add address
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-slate">
          Saved for checkout — your default address is offered first.
        </p>
        {addrErr && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
            {addrErr}
          </p>
        )}
        {addrLoading ? (
          <p className="mt-4 text-sm text-slate">Loading addresses…</p>
        ) : addresses.length === 0 && !showForm ? (
          <p className="mt-4 text-sm text-slate">
            No saved addresses yet — add your home or office and checkout
            will offer it to you.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {addresses.map((a) => (
              <li
                key={a.id}
                className="rounded-xl border border-line bg-mist/60 p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{a.label}</span>
                  {a.isDefault && (
                    <span className="rounded-full bg-copper px-2 py-0.5 text-[11px] font-bold text-white">
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate">
                  {a.name}
                  {a.phone ? ` · ${a.phone}` : ""}
                </p>
                <p className="text-sm text-slate">
                  {a.address}
                  {a.city ? `, ${a.city}` : ""}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!a.isDefault && (
                    <button
                      type="button"
                      onClick={() => void makeDefault(a.id)}
                      className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold transition hover:border-ink"
                    >
                      Set as default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditForm(a)}
                    className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold transition hover:border-ink"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeAddress(a.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      confirmDeleteId === a.id
                        ? "border-red-700 bg-red-50 text-red-700"
                        : "border-line bg-surface hover:border-red-700 hover:text-red-700"
                    }`}
                  >
                    {confirmDeleteId === a.id
                      ? "Tap again to delete"
                      : "Delete"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {showForm && (
          <form
            onSubmit={(e) => void saveAddress(e)}
            className="mt-4 rounded-xl border border-line bg-mist/60 p-4"
          >
            <h4 className="font-bold">
              {editingId ? "Edit address" : "Add address"}
            </h4>
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="address-label" className={labelClass}>
                  Label
                </label>
                <input
                  id="address-label"
                  value={form.label}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, label: e.target.value }))
                  }
                  placeholder="Home, Office…"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="address-name" className={labelClass}>
                  Full name
                </label>
                <input
                  id="address-name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  autoComplete="name"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="address-phone" className={labelClass}>
                  Phone
                </label>
                <input
                  id="address-phone"
                  value={form.phone ?? ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  autoComplete="tel"
                  inputMode="tel"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="address-street" className={labelClass}>
                  Street address
                </label>
                <input
                  id="address-street"
                  value={form.address}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, address: e.target.value }))
                  }
                  autoComplete="street-address"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="address-city" className={labelClass}>
                  City
                </label>
                <input
                  id="address-city"
                  value={form.city ?? ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, city: e.target.value }))
                  }
                  autoComplete="address-level2"
                  className={inputClass}
                />
              </div>
              {!editingId && (
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={form.isDefault ?? false}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isDefault: e.target.checked }))
                    }
                    className="accent-copper"
                  />
                  Make this my default address
                </label>
              )}
            </div>
            {formErr && (
              <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
                {formErr}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={formBusy}
                className={primaryButton}
              >
                {formBusy
                  ? "Saving…"
                  : editingId
                    ? "Save changes"
                    : "Add address"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className={ghostButton}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
          </div>
          )}
          {page === "close" && (
          <div className="rounded-2xl border border-red-200 bg-surface p-6 shadow-sm">
        <h3 className="font-display text-base font-extrabold text-red-700">
          Close account
        </h3>
        <p className="mt-1 text-sm leading-6 text-slate">
          This deletes your account and its saved addresses, and signs you
          out everywhere. Your past orders stay on the store&apos;s books.
          This cannot be undone.
        </p>
        {!closing ? (
          <button
            type="button"
            onClick={() => setClosing(true)}
            className="mt-4 rounded-full border border-red-700 px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
          >
            Close my account
          </button>
        ) : (
          <form onSubmit={(e) => void closeAccount(e)} className="mt-4">
            <label htmlFor="close-password" className={labelClass}>
              Enter your password to confirm
            </label>
            <input
              id="close-password"
              type="password"
              value={closePassword}
              onChange={(e) => setClosePassword(e.target.value)}
              autoComplete="current-password"
              className={inputClass}
            />
            {closeErr && (
              <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
                {closeErr}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={closeBusy}
                className="rounded-full bg-red-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
              >
                {closeBusy ? "Closing…" : "Yes, close my account"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setClosing(false);
                  setClosePassword("");
                  setCloseErr("");
                }}
                className={ghostButton}
              >
                Keep my account
              </button>
            </div>
          </form>
        )}
          </div>
          )}
        </>
      )}
    </div>
  );
}
