"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import ProductCard from "@/components/ProductCard";
import {
  fetchCategories,
  fetchProducts,
  fetchServices,
  formatNGN,
  type Product,
  type Service,
} from "@/lib/api";

export default function Home() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    void fetchProducts().then(setProducts);
    void fetchCategories().then(setCategories);
    void fetchServices().then(setServices);
  }, []);

  const featured = products.filter((p) => p.badge).slice(0, 4);
  const heroProduct =
    products.find((p) => p.hero) ??
    products.find((p) => p.badge) ??
    products[0];

  function submitSearch(e: FormEvent) {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <div>
      {/* Hero — a calm white panel: copy and search left, one product right. */}
      <section className="px-4 pt-6 sm:px-6">
        <div className="mx-auto grid max-w-6xl animate-fade-up gap-10 rounded-3xl border border-line bg-surface px-6 py-12 shadow-sm sm:px-10 lg:grid-cols-12 lg:px-14 lg:py-16">
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-copper">
              Technology products · Software · IT consulting
            </p>
            <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Technology for people and businesses.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-7 text-slate">
              Shop tested phones, laptops, accessories, spares and gadgets —
              or work with Centric Labs to build software, websites and
              mobile applications for your business.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="rounded-full bg-copper px-6 py-3 font-semibold text-white transition hover:bg-copper/90"
              >
                Shop products →
              </Link>
              <Link
                href="/services"
                className="rounded-full border border-line bg-surface px-6 py-3 font-semibold hover:border-ink"
              >
                Explore services
              </Link>
            </div>

            <form onSubmit={submitSearch} className="mt-6 flex max-w-xl gap-2" role="search">
              <label htmlFor="hero-search" className="sr-only">
                Search products
              </label>
              <input
                id="hero-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products, brands, spares…"
                className="min-w-0 flex-1 rounded-full border border-line bg-surface px-5 py-3.5 text-sm outline-none placeholder:text-slate focus:border-ink focus:ring-2 focus:ring-ink/10"
              />
              <button
                type="submit"
                className="rounded-full bg-copper px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-copper/90"
              >
                Search
              </button>
            </form>
          </div>

          {heroProduct && (
            <div className="lg:col-span-5">
              <Link
                href={`/shop/${heroProduct.id}`}
                className="block rounded-2xl bg-mist p-4"
              >
                <Image
                  src={heroProduct.image}
                  alt={heroProduct.name}
                  width={800}
                  height={600}
                  className="aspect-[4/3] w-full rounded-xl object-cover"
                  priority
                />
                <span className="flex items-center justify-between gap-3 px-1 pt-4">
                  <span>
                    <span className="block text-xs text-slate">
                      {heroProduct.category}
                    </span>
                    <span className="mt-0.5 block font-display text-lg font-bold leading-snug">
                      {heroProduct.name}
                    </span>
                  </span>
                  <span className="shrink-0 font-display text-xl font-extrabold">
                    {formatNGN(heroProduct.price)}
                  </span>
                </span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Trust — one quiet line, no boxes. */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-label="Why choose Centric Labs">
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate">
          {[
            "Every device tested before sale",
            "Pay on delivery in Lagos",
            "Delivery across Nigeria",
            "Software and IT support",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span aria-hidden="true" className="font-bold text-copper">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* Company pathways — the store and services as one Centric Labs. */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6" aria-label="Centric Labs products and services">
        <div className="grid gap-4 md:grid-cols-2">
          <Link href="/shop" className="rounded-2xl border border-line bg-surface p-6 shadow-sm transition hover:border-ink sm:p-8">
            <span aria-hidden="true" className="block h-0.5 w-8 bg-copper" />
            <h2 className="mt-5 font-display text-2xl font-extrabold">Buy technology</h2>
            <p className="mt-2 leading-7 text-slate">
              Phones, laptops, computers, accessories, spares and gadgets,
              tested before sale and supported after delivery.
            </p>
            <span className="mt-5 inline-block font-semibold text-copper">Shop products →</span>
          </Link>
          <Link href="/services" className="rounded-2xl bg-ink p-6 text-white shadow-sm transition hover:bg-ink/95 sm:p-8">
            <span aria-hidden="true" className="block h-0.5 w-8 bg-copper" />
            <h2 className="mt-5 font-display text-2xl font-extrabold">Build with Centric Labs</h2>
            <p className="mt-2 leading-7 text-white/75">
              Software, websites, online stores, mobile applications and IT
              consulting for businesses that need practical technology.
            </p>
            <span className="mt-5 inline-block font-semibold text-white">Explore services →</span>
          </Link>
        </div>
      </section>

      {/* Categories — clean pills, scrollable on mobile. */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Browse categories
          </h2>
          <Link href="/shop" className="shrink-0 font-semibold text-ink hover:underline">
            View all
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/shop?category=${encodeURIComponent(cat)}`}
              className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold transition hover:border-ink"
            >
              {cat}{" "}
              <span className="font-normal text-slate">
                ({products.filter((p) => p.category === cat).length})
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">
            Featured Devices
          </h2>
          <Link href="/shop" className="shrink-0 font-semibold text-copper hover:underline">
            View all {products.length > 0 ? `${products.length} ` : ""}products →
          </Link>
        </div>
        {featured.length === 0 ? (
          <p className="mt-4 text-slate">Loading products…</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {featured.map((p, i) => (
              <ProductCard key={p.id} product={p} delay={i * 60} />
            ))}
          </div>
        )}
      </section>

      {/* Services — a price list, not a grid of identical cards. */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">
              Digital services for your business
            </h2>
            <p className="mt-2 max-w-2xl text-slate">
              Software development, IT consulting, websites, online stores
              and mobile apps — quoted within one business day.
            </p>
          </div>
          <Link
            href="/services"
            className="rounded-full bg-copper px-5 py-2.5 font-semibold text-white transition hover:bg-copper/90"
          >
            Request a quote
          </Link>
        </div>
        <div className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
          {services.map((s) => (
            <Link key={s.id} href="/services" className="flex items-center justify-between gap-4 px-6 py-5 transition hover:bg-mist">
              <span>
                <span className="block text-xs text-slate">{s.tagline}</span>
                <span className="mt-0.5 block font-display text-lg font-bold leading-snug">
                  {s.name}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-xs text-slate">From</span>
                <span className="font-display text-lg font-extrabold">
                  {formatNGN(s.startingFrom)}
                </span>
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-center text-sm text-slate">
          Need a custom project?{" "}
          <Link href="/services" className="font-semibold text-copper hover:underline">
            Contact us for a quote →
          </Link>
        </p>
      </section>

      {/* Why shop with us — short columns under a small copper rule. */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-3xl font-extrabold tracking-tight">
          Why choose Centric Labs
        </h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {[
            {
              title: "Tested before sale",
              text: "Every phone and laptop is checked — battery health, screen, ports — before it leaves us.",
            },
            {
              title: "Flexible payment",
              text: "Pay on delivery in Lagos, by bank transfer, or online through the store checkout.",
            },
            {
              title: "Real support",
              text: "Questions about a device, an order or a project? Contact Centric Labs at centurytech.it@gmail.com.",
            },
          ].map((item) => (
            <div key={item.title}>
              <span aria-hidden="true" className="block h-0.5 w-8 bg-copper" />
              <p className="mt-4 font-display text-lg font-bold">{item.title}</p>
              <p className="mt-2 text-sm leading-6 text-slate">{item.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl border border-line bg-surface px-6 py-10 text-center shadow-sm sm:px-10">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">
            Need help choosing a device or starting a project?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl leading-7 text-slate">
            Tell Centric Labs what you need and we will point you to the right
            product, service or next step.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="rounded-full bg-copper px-6 py-3 font-semibold text-white transition hover:bg-copper/90">
              Contact us
            </Link>
            <Link href="/about" className="rounded-full border border-line bg-surface px-6 py-3 font-semibold transition hover:border-ink">
              About Centric Labs
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
