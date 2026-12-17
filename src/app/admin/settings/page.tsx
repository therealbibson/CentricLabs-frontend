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
  DEFAULT_HERO_SETTINGS,
  type BankSettings,
  type ContactSettings,
  type HeroSettings,
} from "@/lib/api";
import {
  fetchBankSettingsAdmin,
  fetchContactSettingsAdmin,
  fetchHeroSettingsAdmin,
  updateBankSettingsAdmin,
  updateContactSettingsAdmin,
  updateHeroSettingsAdmin,
  uploadProductImage,
  UploadError,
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

async function compressHeroImage(file: File): Promise<File> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that image file."));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not process that image in this browser."));
    img.src = dataUrl;
  });
  const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not process that image in this browser.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.82),
  );
  if (!blob) throw new Error("Could not process that image in this browser.");
  return new File([blob], "centric-labs-hero.jpg", { type: "image/jpeg" });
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
  const [heroForm, setHeroForm] = useState<HeroSettings>(DEFAULT_HERO_SETTINGS);
  const [heroLoading, setHeroLoading] = useState(true);
  const [heroLoadError, setHeroLoadError] = useState("");
  const [heroUploading, setHeroUploading] = useState(false);
  const heroSave = useSaveState();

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
    void fetchHeroSettingsAdmin()
      .then((settings) => setHeroForm({ ...DEFAULT_HERO_SETTINGS, ...settings }))
      .catch((err: Error) => setHeroLoadError(err.message))
      .finally(() => setHeroLoading(false));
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

  async function submitHero(event: FormEvent) {
    event.preventDefault();
    heroSave.start();
    try {
      const saved = await updateHeroSettingsAdmin(heroForm);
      setHeroForm({ ...DEFAULT_HERO_SETTINGS, ...saved });
      heroSave.succeed();
    } catch (err) {
      heroSave.fail(err instanceof Error ? err.message : "Could not save hero image.");
    }
  }

  async function chooseHeroImage(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      heroSave.fail("That file is not an image — choose a JPG, PNG or WebP file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      heroSave.fail("That image is over 5MB — choose a smaller file.");
      return;
    }
    setHeroUploading(true);
    heroSave.edited();
    try {
      const compressed = await compressHeroImage(file);
      try {
        const { url } = await uploadProductImage(compressed);
        setHeroForm({ imageUrl: url });
      } catch (err) {
        if (err instanceof UploadError && err.status >= 500) {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("Could not read that image file."));
            reader.readAsDataURL(compressed);
          });
          setHeroForm({ imageUrl: dataUrl });
        } else {
          throw err;
        }
      }
    } catch (err) {
      heroSave.fail(err instanceof Error ? err.message : "Could not upload that image.");
    } finally {
      setHeroUploading(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-line bg-surface px-4 py-3 text-base outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 sm:text-sm";

  return (
    <AdminShell>
      <AdminPageHeader
        title="Settings"
        subtitle="Homepage hero image, contact details customers can use to reach Centric Labs, and the bank account they pay into."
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

      {heroLoadError && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
          Could not load hero image: {heroLoadError}
        </p>
      )}

      {heroLoading ? (
        <p className="mt-6 text-slate">Loading hero image…</p>
      ) : (
        <form
          onSubmit={submitHero}
          className="mt-6 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6"
        >
          <h2 className="text-lg font-extrabold">Homepage hero image</h2>
          <p className="mt-1 text-sm text-slate">
            Upload a real Centric Labs storefront photo. It appears large on the homepage, with the featured product card overlaid at the bottom. Leave it empty to use the Centric Labs signboard.
          </p>
          <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-mist">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroForm.imageUrl || "/centric-labs-signboard.svg"}
              alt="Homepage hero preview"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-ink px-5 py-3 font-semibold text-white hover:bg-ink/90">
              {heroUploading ? "Uploading…" : "Upload storefront image"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={heroUploading}
                onChange={(event) => void chooseHeroImage(event.target.files?.[0])}
              />
            </label>
            {heroForm.imageUrl && (
              <button
                type="button"
                className="min-h-11 rounded-lg border border-line px-5 py-3 font-semibold hover:border-ink"
                onClick={() => {
                  setHeroForm({ imageUrl: "" });
                  heroSave.edited();
                }}
              >
                Use signboard instead
              </button>
            )}
          </div>
          <div className="mt-4">
            <SaveButton state={heroSave.state} idleLabel="Save hero image" />
            {heroSave.error && (
              <p className="mt-2 text-sm font-semibold text-red-700">{heroSave.error}</p>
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
