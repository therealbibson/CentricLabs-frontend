"use client";

import { useEffect, useState, type FormEvent } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/admin-ui";
import {
  DEFAULT_BANK_SETTINGS,
  DEFAULT_CONTACT_SETTINGS,
  type BankSettings,
  type ContactSettings,
} from "@/lib/api";
import {
  fetchBankSettingsAdmin,
  fetchContactSettingsAdmin,
  updateBankSettingsAdmin,
  updateContactSettingsAdmin,
} from "@/lib/admin";

const fields: Array<{
  key: keyof ContactSettings;
  label: string;
  placeholder: string;
  type?: string;
  help?: string;
}> = [
  {
    key: "email",
    label: "Contact email",
    placeholder: "centurytech.it@gmail.com",
    type: "email",
  },
  {
    key: "phone",
    label: "Phone number",
    placeholder: "+234 800 000 0000",
    type: "tel",
  },
  {
    key: "whatsapp",
    label: "WhatsApp number",
    placeholder: "+234 800 000 0000",
    type: "tel",
    help: "Customers will tap this to start a WhatsApp chat.",
  },
  {
    key: "address",
    label: "Shop / office address",
    placeholder: "Street, area, city, state",
  },
  {
    key: "openingHours",
    label: "Opening hours",
    placeholder: "Monday–Saturday, 9am–6pm",
  },
  {
    key: "instagram",
    label: "Instagram",
    placeholder: "@centriclabs or full profile link",
  },
  {
    key: "facebook",
    label: "Facebook",
    placeholder: "Page name or full profile link",
  },
  {
    key: "x",
    label: "X (Twitter)",
    placeholder: "@centriclabs or full profile link",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    placeholder: "Company page link",
  },
  {
    key: "telegram",
    label: "Telegram",
    placeholder: "@centriclabs or full profile link",
  },
];

const bankFields: Array<{
  key: keyof BankSettings;
  label: string;
  placeholder: string;
  inputMode?: "numeric";
  help?: string;
}> = [
  {
    key: "bankName",
    label: "Bank name",
    placeholder: "e.g. Opay, GTBank, Access Bank",
  },
  {
    key: "accountNumber",
    label: "Account number",
    placeholder: "10-digit account number",
    inputMode: "numeric",
  },
  {
    key: "accountName",
    label: "Account name",
    placeholder: "Name on the account",
    help: "Customers see these details at bank-transfer checkout and transfer into this account.",
  },
];

export default function AdminSettingsPage() {
  const [form, setForm] = useState<ContactSettings>(
    DEFAULT_CONTACT_SETTINGS,
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [bankForm, setBankForm] = useState<BankSettings>(
    DEFAULT_BANK_SETTINGS,
  );
  const [bankLoading, setBankLoading] = useState(true);
  const [bankSaving, setBankSaving] = useState(false);
  const [bankError, setBankError] = useState("");
  const [bankNotice, setBankNotice] = useState("");

  useEffect(() => {
    void fetchContactSettingsAdmin()
      .then((settings) =>
        setForm({ ...DEFAULT_CONTACT_SETTINGS, ...settings }),
      )
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
    void fetchBankSettingsAdmin()
      .then((settings) =>
        setBankForm({ ...DEFAULT_BANK_SETTINGS, ...settings }),
      )
      .catch((err: Error) => setBankError(err.message))
      .finally(() => setBankLoading(false));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await updateContactSettingsAdmin(form);
      setForm({ ...DEFAULT_CONTACT_SETTINGS, ...saved });
      setNotice(
        "Contact details saved. They now show on the Contact page and in the desktop footer.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save contact details.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitBank(event: FormEvent) {
    event.preventDefault();
    setBankSaving(true);
    setBankError("");
    setBankNotice("");
    try {
      const saved = await updateBankSettingsAdmin(bankForm);
      setBankForm({ ...DEFAULT_BANK_SETTINGS, ...saved });
      setBankNotice(
        "Bank details saved. Customers now see this account at bank-transfer checkout.",
      );
    } catch (err) {
      setBankError(
        err instanceof Error ? err.message : "Could not save bank details.",
      );
    } finally {
      setBankSaving(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-line bg-surface px-4 py-3 text-base outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 sm:text-sm";

  return (
    <AdminShell>
      <AdminPageHeader
        title="Settings"
        subtitle="Contact details customers can use to reach Centric Labs, and the bank account they pay into. Leave a contact field blank to hide it."
      />

      {error && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-6 rounded-xl bg-green-50 p-4 font-semibold text-green-800">
          {notice}
        </p>
      )}

      {loading ? (
        <p className="mt-6 text-slate">Loading contact details…</p>
      ) : (
        <form
          onSubmit={submit}
          className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:grid-cols-2 sm:p-6"
        >
          <h2 className="text-lg font-extrabold sm:col-span-2">
            Contact details
          </h2>
          {fields.map((field) => (
            <label
              key={field.key}
              className={`text-sm font-semibold ${
                field.key === "address" || field.key === "openingHours"
                  ? "sm:col-span-2"
                  : ""
              }`}
            >
              {field.label}
              <input
                type={field.type ?? "text"}
                value={form[field.key]}
                onChange={(event) =>
                  setForm({ ...form, [field.key]: event.target.value })
                }
                placeholder={field.placeholder}
                className={inputClass}
              />
              {field.help && (
                <span className="mt-1 block text-xs font-normal text-slate">
                  {field.help}
                </span>
              )}
            </label>
          ))}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-11 w-full rounded-lg bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink/90 disabled:opacity-50 sm:w-auto"
            >
              {saving ? "Saving…" : "Save contact details"}
            </button>
          </div>
        </form>
      )}

      {bankError && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
          {bankError}
        </p>
      )}
      {bankNotice && (
        <p className="mt-6 rounded-xl bg-green-50 p-4 font-semibold text-green-800">
          {bankNotice}
        </p>
      )}

      {bankLoading ? (
        <p className="mt-6 text-slate">Loading bank details…</p>
      ) : (
        <form
          onSubmit={submitBank}
          className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:grid-cols-2 sm:p-6"
        >
          <h2 className="text-lg font-extrabold sm:col-span-2">
            Bank details for receiving payments
          </h2>
          {bankFields.map((field) => (
            <label
              key={field.key}
              className={`text-sm font-semibold ${
                field.key === "accountName" ? "sm:col-span-2" : ""
              }`}
            >
              {field.label}
              <input
                type="text"
                inputMode={field.inputMode}
                value={bankForm[field.key]}
                onChange={(event) =>
                  setBankForm({
                    ...bankForm,
                    [field.key]: event.target.value,
                  })
                }
                placeholder={field.placeholder}
                className={inputClass}
              />
              {field.help && (
                <span className="mt-1 block text-xs font-normal text-slate">
                  {field.help}
                </span>
              )}
            </label>
          ))}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={bankSaving}
              className="min-h-11 w-full rounded-lg bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink/90 disabled:opacity-50 sm:w-auto"
            >
              {bankSaving ? "Saving…" : "Save bank details"}
            </button>
          </div>
        </form>
      )}
    </AdminShell>
  );
}
