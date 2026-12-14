"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatNGN, type Product } from "@/lib/api";

export default function ProductCard({
  product,
  delay = 0,
}: {
  product: Product;
  delay?: number;
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    add(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  return (
    <article
      style={{ animationDelay: `${delay}ms` }}
      className="group flex animate-fade-in flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <Link href={`/shop/${product.id}`} className="relative block bg-mist">
        <Image
          src={product.image}
          alt={product.name}
          width={800}
          height={600}
          className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          loading="lazy"
        />
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold text-ink shadow-sm">
            {product.badge}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p>
          <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-semibold text-slate ring-1 ring-line">
            {product.category}
          </span>
        </p>
        <Link href={`/shop/${product.id}`}>
          <h3 className="mt-2 line-clamp-2 font-display text-base font-bold leading-snug hover:text-slate sm:text-lg">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate">
          {product.description}
        </p>
        {/* Pinned to the card bottom so price and button line up
            across a row however long the name/description run. */}
        <div className="mt-auto pt-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-display text-lg font-extrabold sm:text-xl">
            {formatNGN(product.price)}
          </span>
          {product.oldPrice && (
            <span className="text-sm text-slate line-through">
              {formatNGN(product.oldPrice)}
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-slate">
          <span
            aria-hidden="true"
            className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
              product.stock > 0 ? "bg-copper" : "bg-slate"
            }`}
          />
          {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
        </p>
        {/* Assurance strip — the signature element: trust, stated quietly.
            Digital items get a delivery note instead of a warranty. */}
        <p className="mt-3 border-t border-line pt-3 text-xs text-slate">
          <span aria-hidden="true" className="font-bold text-copper">✓</span>{" "}
          {product.category === "Software" ||
          product.badge === "Digital Delivery"
            ? "Delivered digitally"
            : "Tested · 1-year warranty"}
        </p>
        <button
          type="button"
          onClick={handleAdd}
          disabled={product.stock === 0}
          className="mt-4 w-full rounded-full border border-copper px-4 py-2.5 text-sm font-semibold text-copper transition hover:bg-copper hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {product.stock === 0
            ? "Out of stock"
            : added
              ? "✓ Added to cart"
              : "Add to cart"}
        </button>
        </div>
      </div>
    </article>
  );
}
