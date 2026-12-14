"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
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

type SaveState = "idle" | "saving" | "saved" | "error";

// The save result shows in the button itself — Saving…, then a green
// ✓ Saved (or a red ✗ Not saved) — so it is obvious the change went
// through without looking at the top of the form.
function SaveButton({
  state,
  idleLabel,
}: {
  state: SaveState;
  idleLabel: string;
}) {
  const label =
    state === "saving"
      ? "Saving…"
      : state === "saved"
        ? "✓ Saved"
        : state === "error"
          ? "✗ Not saved — try again"
          : idleLabel;
  const colour =
    state === "saved"
      ? "bg-green-600 hover:bg-green-600"
      : state === "error"
        ? "bg-red-600 hover:bg-red-600"
        : "bg-ink hover:bg-ink/90";
  return (
    <button
      type="submit"
      disabled={state === "saving"}
      aria-live="polite"
      className={`min-h-11 w-full rounded-lg px-6 py-3 font-semibold text-white transition-colors disabled:opacity-60 sm:w-auto ${colour}`}
    >
      {label}
    </button>
  );
}

// Save-state helper: marks saved, then returns the button to its
// normal label after a few seconds. Editing a field also returns it
// to normal, so ✓ Saved never sits over unsaved changes.
function useSaveState() {
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return {
    state,
    error,
    start() {
      if (timer.current) clearTimeout(timer.current);
      setError("");
      setState("saving");
    },
    succeed() {
      setState("saved");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), 4000);
    },
    fail(message: string) {
      setError(message);
      setState("error");
    },
    edited() {
      if (timer.current) clearTimeout(timer.current);
      setError("");
      setState((current) => (current === "saving" ? current : "idle"));
    },
  };
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState<ContactSettings>(
    DEFAULT_CONTACT_SETTINGS,
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const contactSave = useSaveState();
  const [bankForm, setBankForm] = useState<BankSettings>(
    DEFAULT_BANK_SETTINGS,
  );
  const [bankLoading, setBankLoading] = useState(true);
  const [bankLoadError, setBankLoadError] = useState("");
  const bankSave = useSaveState();

  useEffect(() => {
    void fetchContactSettingsAdmin()
      .then((settings) =>
        setForm({ ...DEFAULT_CONTACT_SETTINGS, ...settings }),
      )
      .catch((err: Error) => setLoadError(err.message))
      .finally(() => setLoading(false));
    void fetchBankSettingsAdmin()
      .then((settings) =>
        setBankForm({ ...DEFAULT_BANK_SETTINGS, ...settings }),
      )
      .catch((err: Error) => setBankLoadError(err.message))
      .finally(() => setBankLoading(false));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    contactSave.start();
    try {
      const saved = await updateContactSettingsAdmin(form);
      setForm({ ...DEFAULT_CONTACT_SETTINGS, ...saved });
      contactSave.succeed();
    } catch (err) {
      contactSave.fail(
        err instanceof Error ? err.message : "Could not save contact details.",
      );
    }
  }

  async function submitBank(event: FormEvent) {
    event.preventDefault();
    bankSave.start();
    try {
      const saved = await updateBankSettingsAdmin(bankForm);
      setBankForm({ ...DEFAULT_BANK_SETTINGS, ...saved });
      bankSave.succeed();
    } catch (err) {
      bankSave.fail(
        err instanceof Error ? err.message : "Could not save bank details.",
      );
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

      {loadError && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
          Could not load contact details: {loadError}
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
                onChange={(event) => {
                  setForm({ ...form, [field.key]: event.target.value });
                  contactSave.edited();
                }}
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
            <SaveButton state={contactSave.state} idleLabel="Save contact details" />
            {contactSave.error && (
              <p className="mt-2 text-sm font-semibold text-red-700">
                {contactSave.error}
              </p>
            )}
          </div>
        </form>
      )}

      {bankLoadError && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
          Could not load bank details: {bankLoadError}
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
                onChange={(event) => {
                  setBankForm({
                    ...bankForm,
                    [field.key]: event.target.value,
                  });
                  bankSave.edited();
                }}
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
            <SaveButton state={bankSave.state} idleLabel="Save bank details" />
            {bankSave.error && (
              <p className="mt-2 text-sm font-semibold text-red-700">
                {bankSave.error}
              </p>
            )}
          </div>
        </form>
      )}
    </AdminShell>
  );
}
