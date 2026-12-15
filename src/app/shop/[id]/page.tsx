"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { fetchProduct, formatNGN, type Product } from "@/lib/api";
import QtyStepper from "@/components/QtyStepper";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null | undefined>(undefined);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [imageSize, setImageSize] = useState<{
    src: string;
    width: number;
    height: number;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    void fetchProduct(id).then((p) => setProduct(p ?? null));
  }, [id]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [previewOpen]);

  if (product === undefined) {
    return <p className="mx-auto max-w-6xl p-10 text-slate">Loading product…</p>;
  }

  if (product === null) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl font-extrabold">Product not found</h1>
        <p className="mt-2 text-slate">
          That product may have been removed or renamed.
        </p>
        <Link href="/shop" className="mt-6 inline-block font-semibold text-ink hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const isDigital =
    product.category === "Software" || product.badge === "Digital Delivery";

  const handleAdd = () => {
    add(product, qty);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  };

  const measured =
    imageSize && imageSize.src === product.image ? imageSize : null;
  const ratio = measured ? measured.width / measured.height : null;
  const isExtreme = ratio !== null && (ratio < 0.85 || ratio > 1.85);
  const frameAspect = measured
    ? ratio! < 0.85
      ? "4 / 5"
      : ratio! > 1.85
        ? "16 / 9"
        : `${measured.width} / ${measured.height}`
    : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link href="/shop" className="font-semibold text-ink hover:underline">
        Back to shop
      </Link>
      <div className="mt-6 grid gap-8 md:grid-cols-2 md:items-start lg:gap-12">
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          aria-label={`Preview ${product.name} image`}
          style={frameAspect ? { aspectRatio: frameAspect } : undefined}
          className={`group relative block w-full cursor-zoom-in overflow-hidden rounded-3xl border border-line text-left shadow-sm transition-shadow duration-500 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper focus-visible:ring-offset-2 md:sticky md:top-24 ${
            frameAspect ? "" : "aspect-[4/3]"
          } ${
            isExtreme
              ? "bg-[radial-gradient(circle_at_50%_35%,#ffffff_0%,#f6f7f9_72%)]"
              : "bg-mist"
          }`}
        >
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 540px, (min-width: 768px) 46vw, 100vw"
            className={`transition-transform duration-700 ease-out will-change-transform group-hover:scale-[1.06] group-hover:-translate-y-1 motion-reduce:transform-none motion-reduce:transition-none ${
              isExtreme
                ? "object-contain p-5 drop-shadow-[0_14px_24px_rgba(28,39,51,0.12)] sm:p-8"
                : "object-cover object-center"
            }`}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth && img.naturalHeight) {
                setImageSize({
                  src: product.image,
                  width: img.naturalWidth,
                  height: img.naturalHeight,
                });
              }
            }}
            priority
          />
          <span className="absolute bottom-4 left-4 rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold text-slate shadow-sm ring-1 ring-line backdrop-blur">
            {product.category}
          </span>
          <span className="absolute bottom-4 right-4 rounded-full bg-ink/80 px-3 py-1 text-xs font-semibold text-white opacity-90 shadow-sm backdrop-blur transition duration-300 group-hover:opacity-100">
            Tap to preview
          </span>
        </button>
        <div>
          {product.badge && (
            <span className="inline-block rounded-full bg-mist px-3 py-1 text-xs font-semibold text-ink ring-1 ring-line">
              {product.badge}
            </span>
          )}
          <p className="mt-3 text-sm text-slate">{product.category}</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {product.name}
          </h1>
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-3xl font-extrabold">{formatNGN(product.price)}</span>
            {product.oldPrice && (
              <span className="text-lg text-slate line-through">
                {formatNGN(product.oldPrice)}
              </span>
            )}
          </div>
          <p className="mt-4 leading-7 text-slate">{product.description}</p>
          <p className="mt-3 text-sm text-slate">
            <span
              aria-hidden="true"
              className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
                product.stock > 0 ? "bg-copper" : "bg-slate"
              }`}
            />
            {product.stock > 0
              ? `${product.stock} in stock`
              : "Out of stock — ask us about restock dates"}
          </p>
          <p className="mt-3 border-t border-line pt-3 text-xs text-slate">
            <span aria-hidden="true" className="font-bold text-copper">✓</span>{" "}
            {isDigital ? "Delivered digitally" : "Tested · 1-year warranty"}
          </p>

          {/* Specs — clean hairline rows. */}
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {[
              isDigital
                ? ["Delivery", "Digital delivery"]
                : ["Condition", "Tested"],
              isDigital
                ? ["Format", "Digital"]
                : ["Warranty", "1 year"],
              isDigital
                ? ["Support", "Contact Centric Labs"]
                : ["Delivery", "Lagos + nationwide"],
            ].map(([term, value]) => (
              <div key={term} className="flex items-center justify-between py-3">
                <dt className="text-sm text-slate">{term}</dt>
                <dd className="text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QtyStepper
              qty={qty}
              onDecrease={() => setQty((q) => Math.max(1, q - 1))}
              onIncrease={() =>
                setQty((q) => Math.min(product.stock, q + 1))
              }
              decreaseDisabled={qty <= 1}
              increaseDisabled={qty >= product.stock}
              itemName={product.name}
            />
            <button
              type="button"
              onClick={handleAdd}
              disabled={product.stock === 0}
              className="rounded-full bg-copper px-6 py-3 font-semibold text-white transition hover:bg-copper/90 active:scale-[0.98] disabled:opacity-40"
            >
              {added ? "Added to cart" : "Add to cart"}
            </button>
            <Link
              href="/cart"
              className="rounded-lg border border-line bg-surface px-6 py-3 font-semibold hover:border-ink"
            >
              View cart
            </Link>
          </div>

          <div className="mt-8 rounded-2xl bg-mist p-5 text-sm leading-6 text-slate">
            <p className="font-display font-bold text-ink">Delivery and payment</p>
            <p className="mt-1">
              Pay on delivery in Lagos. Nationwide delivery in 2–5 working
              days. Questions? Email{" "}
              <a className="font-semibold text-ink hover:underline" href="mailto:centurytech.it@gmail.com">
                centurytech.it@gmail.com
              </a>
              .
            </p>
          </div>
        </div>
      </div>

      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} image preview`}
          className="fixed inset-0 z-[100] flex animate-fade-in items-center justify-center bg-ink/95 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setPreviewOpen(false)}
        >
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            aria-label="Close image preview"
            className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-2xl font-light text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            ×
          </button>
          <figure
            className="relative h-full w-full max-w-6xl animate-pop"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes="100vw"
              className="object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.35)]"
              priority
            />
            <figcaption className="absolute bottom-0 left-1/2 max-w-[92%] -translate-x-1/2 truncate rounded-full bg-black/55 px-4 py-2 text-sm font-semibold text-white backdrop-blur">
              {product.name}
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
