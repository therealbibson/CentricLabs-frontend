"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import { fetchCategories, fetchProducts, type Product } from "@/lib/api";

function ShopContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "All";
  const initialQuery = searchParams.get("q") ?? "";
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([fetchProducts(), fetchCategories()]).then(
      ([prods, cats]) => {
        setProducts(prods);
        setCategories(cats);
        setLoading(false);
      },
    );
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter(
      (p) =>
        (category === "All" || p.category === category) &&
        (q === "" ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)),
    );
    switch (sort) {
      case "price-asc":
        return [...list].sort((a, b) => a.price - b.price);
      case "price-desc":
        return [...list].sort((a, b) => b.price - a.price);
      case "name-asc":
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      case "newest":
        // Products carry no created date, so "newest" is the reverse of
        // catalogue order — products are appended as they are added.
        return [...list].reverse();
      default:
        return list;
    }
  }, [products, category, query, sort]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        Shop
      </h1>
      <p className="mt-2 max-w-2xl text-slate">
        Phones, laptops, spares, accessories, gadgets and more — prices in
        Naira, delivery across Nigeria.
      </p>

      <div className="mt-6 flex max-w-2xl gap-2" role="search">
        <label htmlFor="shop-search" className="sr-only">
          Search products
        </label>
        <input
          id="shop-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products… e.g. iPhone, charger, laptop"
          className="min-w-0 flex-1 rounded-full border border-line bg-surface px-5 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10"
        />
        <span className="rounded-full bg-surface px-4 py-3 text-sm font-semibold text-slate shadow-sm ring-1 ring-line">
          {filtered.length} found
        </span>
      </div>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        {["All", ...categories].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            aria-pressed={category === cat}
            className={`shrink-0 rounded-full px-4 py-3 text-sm font-semibold transition sm:py-2 ${
              category === cat
                ? "bg-copper text-white"
                : "border border-line bg-surface text-ink hover:border-ink"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Sort — full-width and 44px+ tall on mobile, compact inline
          on desktop. */}
      <div className="mt-4 flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
        <label htmlFor="shop-sort" className="text-sm font-semibold">
          Sort by
        </label>
        <select
          id="shop-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="w-full rounded-full border border-line bg-surface px-4 py-3 text-sm font-semibold outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 sm:w-auto sm:py-2"
        >
          <option value="featured">Featured</option>
          <option value="price-asc">Price · low to high</option>
          <option value="price-desc">Price · high to low</option>
          <option value="name-asc">Name A–Z</option>
          <option value="newest">Newest</option>
        </select>
      </div>

      {loading ? (
        <div
          className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4"
          aria-label="Loading products"
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl border border-line bg-surface p-5 shadow-sm"
            >
              <div className="aspect-[4/3] rounded-xl bg-mist" />
              <div className="mt-4 h-4 w-2/3 rounded bg-mist" />
              <div className="mt-2 h-4 w-1/2 rounded bg-mist" />
              <div className="mt-4 h-10 rounded-lg bg-mist" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-line bg-surface p-8 text-center text-slate shadow-sm">
          No products match that search. Try a different word or category.
        </p>
      ) : (
        <>
          <p className="mt-8 text-sm text-slate">
            {filtered.length} product{filtered.length === 1 ? "" : "s"}
            {category !== "All" ? ` · ${category}` : ""}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((p, i) => (
              <ProductCard key={p.id} product={p} delay={Math.min(i, 7) * 40} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<p className="p-10 text-slate">Loading shop…</p>}>
      <ShopContent />
    </Suspense>
  );
}
