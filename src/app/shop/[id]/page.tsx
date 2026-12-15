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

  useEffect(() => {
    void fetchProduct(id).then((p) => setProduct(p ?? null));
  }, [id]);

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
        <div
          style={frameAspect ? { aspectRatio: frameAspect } : undefined}
          className={`relative w-full overflow-hidden rounded-3xl border border-line shadow-sm md:sticky md:top-24 ${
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
            className={
              isExtreme
                ? "object-contain p-5 drop-shadow-[0_14px_24px_rgba(28,39,51,0.12)] sm:p-8"
                : "object-cover object-center"
            }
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
        </div>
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
    </div>
  );
}
