"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import AdminShell from "@/components/AdminShell";
import { AdminPageHeader, IconPlus } from "@/components/admin-ui";
import FilterSheet from "@/components/FilterSheet";
import {
 createProduct,
 deleteProduct,
 fetchAdminProducts,
 updateProduct,
 UploadError,
 uploadProductImage,
} from "@/lib/admin";
import { fetchCategories, formatNGN, type Product } from "@/lib/api";

interface FormState {
 name: string;
 category: string;
 price: string;
 oldPrice: string;
 description: string;
 stock: string;
 badge: string;
 image: string;
}

const EMPTY_FORM: FormState = {
 name: "",
 category: "Phones",
 price: "",
 oldPrice: "",
 description: "",
 stock: "",
 badge: "",
 image: "",
};

// The 7 catalogue categories — the Add/Edit form falls back to these when
// the categories fetch returns nothing, so the dropdown always has options.
const FALLBACK_CATEGORIES = [
 "Phones",
 "Laptops & Computers",
 "Accessories",
 "Spares",
 "Gadgets",
 "Software",
 "General Goods",
];

// The badges in use — the form offers only these, so a badge is always
// one of the known values. A product edited with an older badge keeps it
// (see the extra option in the select below); there is no free-text way
// to invent a new one.
const BADGE_OPTIONS = [
 "Best Seller",
 "New",
 "Premium",
 "Sale",
 "Digital Delivery",
];

// Image upload limits: originals over 5MB are rejected; anything larger
// than 1200px on its longest side is downscaled on a canvas and re-encoded
// as JPEG quality 0.82, then uploaded to Cloudinary — the product stores
// the returned Cloudinary URL. If Cloudinary is not configured on the
// server, the compressed image is stored with the product as a data URI
// instead (the original v1 behaviour), so adding products is never
// blocked on it. Pasting an image URL still works as before, and
// products already stored as data URIs keep rendering.
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_SIDE = 1200;
const JPEG_QUALITY = 0.82;

function compressImageFile(file: File): Promise<string> {
 return new Promise((resolve, reject) => {
 const objectUrl = URL.createObjectURL(file);
 const img = new Image();
 img.onload = () => {
 URL.revokeObjectURL(objectUrl);
 const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.width, img.height));
 const width = Math.max(1, Math.round(img.width * scale));
 const height = Math.max(1, Math.round(img.height * scale));
 const canvas = document.createElement("canvas");
 canvas.width = width;
 canvas.height = height;
 const ctx = canvas.getContext("2d");
 if (!ctx) {
 reject(new Error("Could not process that image in this browser."));
 return;
 }
 ctx.drawImage(img, 0, 0, width, height);
 resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
 };
 img.onerror = () => {
 URL.revokeObjectURL(objectUrl);
 reject(new Error("Could not read that image file."));
 };
 img.src = objectUrl;
 });
}

function InlineNumberInput({
 value,
 integer = false,
 className,
 ariaLabel,
 onSave,
 onInvalid,
}: {
 value: number;
 integer?: boolean;
 className: string;
 ariaLabel: string;
 onSave: (value: number) => void;
 onInvalid: () => void;
}) {
 const [text, setText] = useState(String(value));
 useEffect(() => setText(String(value)), [value]);
 return (
 <input
 type="number"
 min={0}
 step={integer ? 1 : "any"}
 value={text}
 onChange={(e) => setText(e.target.value)}
 onBlur={() => {
 const trimmed = text.trim();
 const next = Number(trimmed);
 if (!trimmed || !Number.isFinite(next) || next < 0 || (integer && !Number.isInteger(next))) {
 setText(String(value));
 onInvalid();
 return;
 }
 if (next !== value) onSave(next);
 }}
 className={className}
 aria-label={ariaLabel}
 />
 );
}

export default function AdminProductsPage() {
 const [products, setProducts] = useState<Product[]>([]);
 const [categories, setCategories] = useState<string[]>([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState("");
 const [notice, setNotice] = useState("");
 const [query, setQuery] = useState("");
 const [sort, setSort] = useState("default");
 const [categoryFilter, setCategoryFilter] = useState("All");
 const [stockFilter, setStockFilter] = useState("all");
 const [editingId, setEditingId] = useState<string | null>(null);
 const [showForm, setShowForm] = useState(false);
 const [form, setForm] = useState<FormState>(EMPTY_FORM);
 const [saving, setSaving] = useState(false);
 const [imageError, setImageError] = useState("");
 const [imageNote, setImageNote] = useState("");
 const [imageBusy, setImageBusy] = useState(false);
 const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
 const [deletingId, setDeletingId] = useState<string | null>(null);
 const fileInputRef = useRef<HTMLInputElement>(null);

 const load = () => {
 setLoading(true);
 void fetchAdminProducts()
 .then(setProducts)
 .catch((err: Error) => setError(err.message))
 .finally(() => setLoading(false));
 };

 useEffect(() => {
 load();
 void fetchCategories().then(setCategories);
 }, []);

 // The admin screen scrolls inside #app-scroll on phones. Opening the
 // Add/Edit form replaces the long product list, so reset that inner
 // scroll position — otherwise the form can open halfway down with its
 // first fields above the visible screen.
 useEffect(() => {
 const scroller = document.getElementById("app-scroll");
 scroller?.scrollTo({ top: 0, behavior: "instant" });
 window.scrollTo({ top: 0, behavior: "instant" });
 }, [showForm]);

 const startEdit = (p: Product) => {
 setEditingId(p.id);
 setForm({
 name: p.name,
 category: p.category,
 price: String(p.price),
 oldPrice: p.oldPrice ? String(p.oldPrice) : "",
 description: p.description,
 stock: String(p.stock),
 badge: p.badge ?? "",
 image: p.image,
 });
 setNotice("");
 setImageError("");
 setImageNote("");
 if (fileInputRef.current) fileInputRef.current.value = "";
 setShowForm(true);
 };

 // Back from the form view to the list (back link and Cancel).
 const backToList = () => {
 setShowForm(false);
 setEditingId(null);
 setForm(EMPTY_FORM);
 setError("");
 setImageError("");
 setImageNote("");
 if (fileInputRef.current) fileInputRef.current.value = "";
 };

 const startAdd = () => {
 setEditingId(null);
 setForm(EMPTY_FORM);
 setNotice("");
 setImageError("");
 setImageNote("");
 if (fileInputRef.current) fileInputRef.current.value = "";
 setShowForm(true);
 };

 async function handleImageFile(file: File | undefined) {
 setImageError("");
 if (!file) return;
 if (!file.type.startsWith("image/")) {
 setImageError("That file is not an image — choose a JPG, PNG or WebP file.");
 return;
 }
 if (file.size > MAX_UPLOAD_BYTES) {
 setImageError("That image is over 5MB — choose a smaller file.");
 return;
 }
 setImageBusy(true);
 // dataUri is kept outside the try so the catch can fall back to it.
 let dataUri = "";
 try {
 dataUri = await compressImageFile(file);
 // The compressed JPEG goes to Cloudinary via the backend; the product
 // stores the returned URL, not the data URI.
 const blob = await (await fetch(dataUri)).blob();
 const compressed = new File(
 [blob],
 file.name.replace(/\.[^.]+$/, "") + ".jpg",
 { type: "image/jpeg" }
 );
 const { url } = await uploadProductImage(compressed);
 setForm((f) => ({ ...f, image: url }));
 setImageNote("");
 } catch (err) {
 const message =
 err instanceof Error ? err.message : "Could not upload that image — try a different file.";
 const status = err instanceof UploadError ? err.status : undefined;
 // The server side failed (Cloudinary not configured, or Cloudinary
 // rejected the upload) — keep the compressed image with the product
 // as a data URI (the original v1 behaviour) instead of blocking the
 // admin from adding the product. A 4xx (bad file, session expired,
 // no admin access) is the admin's to fix, so it still shows its
 // error and never falls back.
 const serverFailed =
 dataUri &&
 (message.includes("Cloudinary is not configured") ||
 (typeof status === "number" && status >= 500));
 if (serverFailed) {
 setForm((f) => ({ ...f, image: dataUri }));
 setImageNote(
 "Image stored with the product for now — set up Cloudinary and images will load faster."
 );
 } else {
 setImageError(message);
 }
 } finally {
 setImageBusy(false);
 // Let the admin pick the same file again after removing it.
 if (fileInputRef.current) fileInputRef.current.value = "";
 }
 }

 function removeImage() {
 setForm((f) => ({ ...f, image: "" }));
 setImageError("");
 setImageNote("");
 if (fileInputRef.current) fileInputRef.current.value = "";
 }

 async function submit(e: FormEvent) {
 e.preventDefault();
 if (!form.image.trim()) {
 setError("Add a product image — upload one to continue.");
 document.getElementById("product-image")?.scrollIntoView({ behavior: "smooth" });
 return;
 }
 setSaving(true);
 setError("");
 const body = {
 name: form.name,
 category: form.category,
 price: Number(form.price),
 oldPrice: form.oldPrice ? Number(form.oldPrice) : undefined,
 description: form.description,
 stock: Number(form.stock),
 badge: form.badge || undefined,
 image: form.image,
 };
 try {
 if (editingId) {
 await updateProduct(editingId, body);
 setNotice("Product updated.");
 } else {
 await createProduct(body);
 setNotice("Product added.");
 }
 setEditingId(null);
 setForm(EMPTY_FORM);
 setShowForm(false);
 if (fileInputRef.current) fileInputRef.current.value = "";
 load();
 } catch (err) {
 setError(err instanceof Error ? err.message : "Could not save product.");
 } finally {
 setSaving(false);
 }
 }

 // Deletion is confirmed in the page (Delete turns into
 // "Confirm delete?" + Cancel) rather than a browser dialog.
 async function remove(id: string, name: string) {
 setDeletingId(id);
 try {
 await deleteProduct(id);
 setConfirmDeleteId(null);
 setNotice(`"${name}" deleted.`);
 load();
 } catch (err) {
 setError(err instanceof Error ? err.message : "Could not delete product.");
 } finally {
 setDeletingId(null);
 }
 }

 // Hero picker: at most one product is the home page hero — the server
 // clears the flag on every other product when one is set.
 async function setHero(p: Product, hero: boolean) {
 try {
 await updateProduct(p.id, { hero });
 setNotice(
 hero
 ? `"${p.name}" is now the hero product on the home page.`
 : `"${p.name}" is no longer the hero product.`
 );
 load();
 } catch (err) {
 setError(err instanceof Error ? err.message : "Could not update product.");
 }
 }

 async function quickSave(p: Product, patch: Partial<Product>) {
 try {
 await updateProduct(p.id, patch);
 setNotice(`Updated ${p.name}.`);
 load();
 } catch (err) {
 setError(err instanceof Error ? err.message : "Could not update product.");
 }
 }

 const inputCls =
 "w-full rounded-lg border border-line bg-surface px-4 py-3 text-base outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 sm:py-2.5 sm:text-sm";

 // Search + sort + filter, all client-side on the loaded list.
 const visible = useMemo(() => {
 const q = query.trim().toLowerCase();
 const list = products.filter((p) => {
 if (q !== "" && !p.name.toLowerCase().includes(q)) return false;
 if (categoryFilter !== "All" && p.category !== categoryFilter) {
 return false;
 }
 if (stockFilter === "in" && p.stock <= 0) return false;
 if (stockFilter === "out" && p.stock > 0) return false;
 return true;
 });
 switch (sort) {
 case "name-asc":
 return [...list].sort((a, b) => a.name.localeCompare(b.name));
 case "name-desc":
 return [...list].sort((a, b) => b.name.localeCompare(a.name));
 case "price-asc":
 return [...list].sort((a, b) => a.price - b.price);
 case "price-desc":
 return [...list].sort((a, b) => b.price - a.price);
 case "stock-asc":
 return [...list].sort((a, b) => a.stock - b.stock);
 case "stock-desc":
 return [...list].sort((a, b) => b.stock - a.stock);
 default:
 return list;
 }
 }, [products, query, sort, categoryFilter, stockFilter]);

 // How many sort/filter controls are off their default — shown as a
 // badge on the mobile Filters button.
 const activeFilterCount =
 (sort !== "default" ? 1 : 0) +
 (categoryFilter !== "All" ? 1 : 0) +
 (stockFilter !== "all" ? 1 : 0);
 const clearFilters = () => {
 setSort("default");
 setCategoryFilter("All");
 setStockFilter("all");
 };

 // Categories for the Add/Edit form dropdown — the fetched list, falling
 // back to the 7 known catalogue categories when the fetch returns empty,
 // so the dropdown always has options.
 const formCategories = categories.length > 0 ? categories : FALLBACK_CATEGORIES;

 // Error/notice banners — shown in both views, above the content.
 const banners = (
 <>
 {error && (
 <p className="mb-4 mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
 {error}
 </p>
 )}
 {notice && (
 <p className="mb-4 mt-6 rounded-xl bg-mist p-4 font-semibold">{notice}</p>
 )}
 </>
 );

 return (
 <AdminShell>
 {showForm ? (
 <>
 {/* Form view — the whole screen is the form, with a way back. */}
 <button
 type="button"
 onClick={backToList}
 className="text-sm font-semibold text-slate transition hover:text-ink"
 >
 ← Back to products
 </button>
 {banners}

 {/* Add / edit form */}
 <form
 id="product-form"
 onSubmit={submit}
 className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:grid-cols-2 sm:p-6"
 >
 <h2 className="text-lg font-extrabold sm:col-span-2">
 {editingId ? "Edit product" : "Add a new product"}
 </h2>
 <label className="text-sm font-semibold">
 Name
 <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${inputCls} mt-1`} required placeholder="e.g. iPhone 14 · 128GB" />
 </label>
 <label className="text-sm font-semibold">
 Category
 <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`${inputCls} mt-1`} required>
 {formCategories.map((c) => (
 <option key={c} value={c}>
 {c}
 </option>
 ))}
 {!formCategories.includes(form.category) && form.category !== "" && (
 <option key={form.category} value={form.category}>
 {form.category}
 </option>
 )}
 </select>
 </label>
 <label className="text-sm font-semibold">
 Price (₦)
 <input type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={`${inputCls} mt-1`} required />
 </label>
 <label className="text-sm font-semibold">
 Old price (₦, optional — for sales)
 <input type="number" min={0} value={form.oldPrice} onChange={(e) => setForm({ ...form, oldPrice: e.target.value })} className={`${inputCls} mt-1`} />
 </label>
 <label className="text-sm font-semibold">
 Stock
 <input type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className={`${inputCls} mt-1`} required />
 </label>
 <label className="text-sm font-semibold">
 Badge (optional)
 <select value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} className={`${inputCls} mt-1`}>
 <option value="">No badge</option>
 {BADGE_OPTIONS.map((b) => (
 <option key={b} value={b}>
 {b}
 </option>
 ))}
 {!BADGE_OPTIONS.includes(form.badge) && form.badge !== "" && (
 <option key={form.badge} value={form.badge}>
 {form.badge}
 </option>
 )}
 </select>
 </label>
 <div id="product-image" className="sm:col-span-2">
 <span className="text-sm font-semibold">Product image</span>
 {form.image ? (
 <div className="mt-2 flex items-start gap-3">
 {/* eslint-disable-next-line @next/next/no-img-element */}
 <img
 src={form.image}
 alt="Product preview"
 className="h-24 w-24 rounded-lg border border-line bg-mist object-cover"
 />
 <button
 type="button"
 onClick={removeImage}
 className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:border-ink"
 >
 Remove image
 </button>
 </div>
 ) : null}
 {form.image && imageNote && (
 <p className="mt-2 text-xs text-slate">{imageNote}</p>
 )}
 <div className="mt-2 flex flex-wrap items-center gap-3">
 <label className="cursor-pointer rounded-lg border border-line bg-mist px-4 py-2.5 text-sm font-semibold transition hover:border-ink">
 {imageBusy ? "Uploading…" : "Upload image"}
 <input
 ref={fileInputRef}
 type="file"
 accept="image/*"
 className="hidden"
 onChange={(e) => void handleImageFile(e.target.files?.[0])}
 />
 </label>
 <span className="text-xs text-slate">
 JPG, PNG or WebP · up to 5MB
 </span>
 </div>
 {imageError && (
 <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
 {imageError}
 </p>
 )}
 </div>
 <label className="text-sm font-semibold sm:col-span-2">
 Description
 <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${inputCls} mt-1 min-h-20`} required />
 </label>
 <div className="flex gap-3 sm:col-span-2">
 <button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-ink px-6 py-2.5 font-semibold text-white transition hover:bg-ink/90 disabled:opacity-50">
 {saving ? "Saving…" : editingId ? "Save changes" : "Add product"}
 </button>
 <button type="button" onClick={backToList} className="min-h-11 rounded-lg border border-line bg-surface px-6 py-2.5 font-semibold hover:border-ink">
 Cancel{editingId ? " edit" : ""}
 </button>
 </div>
 </form>
 </>
 ) : (
 <>
 <AdminPageHeader
 title="Products"
 subtitle="Add, edit and price products — changes show in the shop straight away."
 actions={
 <button
 type="button"
 onClick={startAdd}
 className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-copper px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-copper/90 sm:w-auto"
 >
 <IconPlus />
 Add product
 </button>
 }
 />
 {banners}

 {/* List */}
 {/* Mobile: search stays visible, sort + filters collapse behind one
     Filters button (bottom sheet). Desktop: the same row as before. */}
 <div className="mt-6 flex flex-col gap-3 md:flex-row md:flex-wrap">
 <label className="w-full text-sm font-semibold md:min-w-0 md:flex-1 md:basis-56">
 Search
 <input
 type="search"
 value={query}
 onChange={(e) => setQuery(e.target.value)}
 placeholder="Search products…"
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 />
 </label>
 <FilterSheet
 activeCount={activeFilterCount}
 resultCount={visible.length}
 resultNoun="products"
 onClear={clearFilters}
 >
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Sort by
 <select
 value={sort}
 onChange={(e) => setSort(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="default">Default</option>
 <option value="name-asc">Name A–Z</option>
 <option value="name-desc">Name Z–A</option>
 <option value="price-asc">Price · low to high</option>
 <option value="price-desc">Price · high to low</option>
 <option value="stock-asc">Stock · low to high</option>
 <option value="stock-desc">Stock · high to low</option>
 </select>
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Category
 <select
 value={categoryFilter}
 onChange={(e) => setCategoryFilter(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="All">All categories</option>
 {categories.map((c) => (
 <option key={c} value={c}>
 {c}
 </option>
 ))}
 </select>
 </label>
 <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
 Stock
 <select
 value={stockFilter}
 onChange={(e) => setStockFilter(e.target.value)}
 className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal md:text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 md:py-2"
 >
 <option value="all">In &amp; out of stock</option>
 <option value="in">In stock</option>
 <option value="out">Out of stock</option>
 </select>
 </label>
 </FilterSheet>
 </div>
 {loading ? (
 <p className="mt-6 text-slate">Loading products…</p>
 ) : visible.length === 0 ? (
 <p className="mt-6 rounded-2xl border border-line bg-surface p-6 text-slate shadow-sm">
 {products.length === 0
 ? "No products yet — tap Add product to add your first one."
 : "No products match those filters — try a different search or filter."}
 </p>
 ) : (
 <>
 <div className="mt-4 grid gap-3 md:hidden">
 {visible.map((p) => (
 <article key={p.id} className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
 <div className="flex items-start justify-between gap-3">
 <div className="min-w-0">
 <h2 className="break-words font-extrabold">{p.name}</h2>
 <p className="mt-1 text-sm text-slate">{p.category}</p>
 </div>
 {p.hero && <span className="shrink-0 rounded-full bg-copper/10 px-2 py-1 text-xs font-extrabold text-copper">★ Hero</span>}
 </div>
 <div className="mt-4 grid grid-cols-2 gap-3">
 <label className="text-sm font-semibold">Price (₦)
 <InlineNumberInput value={p.price} onSave={(v) => void quickSave(p, { price: v })} onInvalid={() => setError("Enter a valid price of ₦0 or more — the old price was kept.")} className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base outline-none focus:border-ink focus:ring-2 focus:ring-ink/10" ariaLabel={`Price for ${p.name}`} />
 </label>
 <label className="text-sm font-semibold">Stock
 <InlineNumberInput value={p.stock} integer onSave={(v) => void quickSave(p, { stock: v })} onInvalid={() => setError("Enter a valid whole-number stock of 0 or more — the old stock was kept.")} className={`mt-1 w-full rounded-lg border bg-surface px-3 py-3 text-base outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 ${p.stock <= 5 ? "border-copper font-extrabold" : "border-line"}`} ariaLabel={`Stock for ${p.name}`} />
 </label>
 </div>
 {p.oldPrice ? <p className="mt-2 text-xs text-slate">Old price: {formatNGN(p.oldPrice)}</p> : null}
 <div className="mt-4 grid grid-cols-2 gap-2">
 {confirmDeleteId === p.id ? (
 <>
 <p className="col-span-2 text-sm font-semibold text-red-700">Delete "{p.name}"? This cannot be undone.</p>
 <button type="button" disabled={deletingId === p.id} onClick={() => void remove(p.id, p.name)} className="min-h-11 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-60">{deletingId === p.id ? "Deleting…" : "Confirm delete"}</button>
 <button type="button" disabled={deletingId === p.id} onClick={() => setConfirmDeleteId(null)} className="min-h-11 rounded-lg border border-line px-4 text-sm font-semibold text-slate">Cancel</button>
 </>
 ) : (
 <>
 <button type="button" onClick={() => startEdit(p)} className="min-h-11 rounded-lg bg-ink px-4 text-sm font-semibold text-white">Edit</button>
 <button type="button" onClick={() => setConfirmDeleteId(p.id)} className="min-h-11 rounded-lg border border-line px-4 text-sm font-semibold text-slate">Delete</button>
 </>
 )}
 <button type="button" onClick={() => void setHero(p, !p.hero)} className="col-span-2 min-h-11 rounded-lg border border-copper/40 px-4 text-sm font-semibold text-copper">{p.hero ? "Remove hero" : "Set as hero"}</button>
 </div>
 </article>
 ))}
 </div>
 <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm md:block">
 <table className="w-full min-w-[720px] text-left text-sm">
 <thead>
 <tr className="border-b border-line bg-mist text-xs text-slate">
 <th className="px-4 py-3 font-semibold">Product</th>
 <th className="px-4 py-3 font-semibold">Category</th>
 <th className="px-4 py-3 font-semibold">Price</th>
 <th className="px-4 py-3 font-semibold">Stock</th>
 <th className="px-4 py-3 font-semibold">Actions</th>
 </tr>
 </thead>
 <tbody>
 {visible.map((p) => (
 <tr key={p.id} className="border-b border-line last:border-0">
 <td className="px-4 py-3 font-semibold">{p.name}</td>
 <td className="px-4 py-3">{p.category}</td>
 <td className="px-4 py-3">
 <InlineNumberInput value={p.price} onSave={(v) => void quickSave(p, { price: v })} onInvalid={() => setError("Enter a valid price of ₦0 or more — the old price was kept.")} className="w-28 rounded-lg border border-line bg-surface px-2 py-1 outline-none focus:border-ink focus:ring-2 focus:ring-ink/10" ariaLabel={`Price for ${p.name}`} />
 <span className="ml-1 text-xs text-slate">
 {p.oldPrice ? `was ${formatNGN(p.oldPrice)}` : ""}
 </span>
 </td>
 <td className="px-4 py-3">
 <InlineNumberInput value={p.stock} integer onSave={(v) => void quickSave(p, { stock: v })} onInvalid={() => setError("Enter a valid whole-number stock of 0 or more — the old stock was kept.")} className={`w-20 rounded-lg border px-2 py-1 outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 ${p.stock <= 5 ? "border-copper bg-surface font-extrabold" : "border-line bg-surface"}`} ariaLabel={`Stock for ${p.name}`} />
 </td>
 <td className="px-4 py-3">
 <div className="flex flex-wrap items-center gap-3">
 <button type="button" onClick={() => startEdit(p)} className="font-semibold text-ink hover:underline">
 Edit
 </button>
 {confirmDeleteId === p.id ? (
 <>
 <span className="font-semibold text-red-700">Delete "{p.name}"?</span>
 <button type="button" disabled={deletingId === p.id} onClick={() => void remove(p.id, p.name)} className="font-semibold text-red-700 hover:underline disabled:opacity-60">
 {deletingId === p.id ? "Deleting…" : "Confirm delete"}
 </button>
 <button type="button" disabled={deletingId === p.id} onClick={() => setConfirmDeleteId(null)} className="font-semibold text-slate hover:text-ink hover:underline">
 Cancel
 </button>
 </>
 ) : (
 <button type="button" onClick={() => setConfirmDeleteId(p.id)} className="font-semibold text-slate hover:text-ink hover:underline">
 Delete
 </button>
 )}
 {p.hero ? (
 <>
 <span className="rounded-full bg-copper/10 px-2 py-0.5 text-xs font-extrabold text-copper">
 ★ Hero
 </span>
 <button type="button" onClick={() => void setHero(p, false)} className="font-semibold text-slate hover:text-ink hover:underline">
 Remove hero
 </button>
 </>
 ) : (
 <button type="button" onClick={() => void setHero(p, true)} className="font-semibold text-copper hover:underline">
 Set as hero
 </button>
 )}
 </div>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </>
 )}
 <p className="mt-3 text-xs text-slate">
 Tip: change a price or stock number and tap or click away — it
 saves automatically.
 </p>
 </>
 )}
 </AdminShell>
 );
}
