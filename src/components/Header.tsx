"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import Logo from "@/components/Logo";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/cart")
    return pathname === "/cart" || pathname.startsWith("/checkout");
  if (href === "/about")
    return pathname === "/about" || pathname === "/contact";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px]" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5 12 3l9 7.5V21h-6v-6h-6v6H3V10.5Z" />
    </svg>
  );
}

function ShopIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px]" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10" />
    </svg>
  );
}

function ServicesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px]" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.5 6.5a4 4 0 0 0-5.6 5L4 16.4V20h3.6l4.9-4.9a4 4 0 0 0 5-5.6L14 12.9l-3.4-3.4 3.9-3Z" />
    </svg>
  );
}

function AboutIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px]" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" d="M12 11v5" />
      <circle cx="12" cy="8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px]" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h2.2l2.4 12.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20.5 8H6" />
      <circle cx="10" cy="20.5" r="1.3" />
      <circle cx="17.5" cy="20.5" r="1.3" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px]" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path strokeLinecap="round" d="M5 20c1.2-3.2 3.8-5 7-5s5.8 1.8 7 5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path strokeLinecap="round" d="m20 20-3.8-3.8" />
    </svg>
  );
}

export default function Header() {
  const { count } = useCart();
  const { customer, isLoggedIn } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  function submitSearch(e: FormEvent) {
    e.preventDefault();
    const q = search.trim();
    setMobileSearchOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <header className="z-40 shrink-0 sm:sticky sm:top-0">
        {/* Quiet trust line — desktop website chrome; phones use the compact app header. */}
        <div className="hidden border-b border-line bg-surface px-4 py-2 text-center text-xs text-slate sm:block sm:px-6">
          Lagos, Nigeria · Pay on delivery in Lagos · Every device tested
          before sale
        </div>

        <div className="border-b border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <Logo className="h-7 w-auto sm:h-8" />
            </Link>

            {/* Pill search — desktop. Submits to the shop page filter. */}
            <form
              onSubmit={submitSearch}
              className="hidden min-w-0 flex-1 justify-center lg:flex"
              role="search"
            >
              <label htmlFor="header-search" className="sr-only">
                Search products
              </label>
              <input
                id="header-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for phones, laptops, accessories, spares…"
                className="w-full max-w-md rounded-full border border-line bg-mist px-5 py-2.5 text-sm outline-none placeholder:text-slate focus:border-ink focus:bg-surface focus:ring-2 focus:ring-ink/10"
              />
            </form>

            <nav className="hidden items-center gap-5 md:flex" aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                  className={`border-b-2 py-1 text-sm font-semibold ${
                    isActivePath(pathname, item.href)
                      ? "border-copper text-ink"
                      : "border-transparent text-slate hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              {/* Admins and super admins reach the dashboard from the
                  shop header — the same sign-in as the storefront, no
                  separate login. */}
              {(customer?.role === "admin" ||
                customer?.role === "super_admin") && (
                <Link
                  href="/admin"
                  className="border-b-2 border-transparent py-1 text-sm font-semibold text-copper hover:text-copper/80"
                >
                  Dashboard
                </Link>
              )}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-1 lg:ml-0">
              {/* Account — a real sign-in now, not a placeholder. */}
              <Link
                href={isLoggedIn ? "/account" : "/auth/login"}
                aria-label={
                  isLoggedIn
                    ? `My account — signed in as ${customer?.name}`
                    : "Sign in"
                }
                className="flex items-center gap-1.5 rounded-full p-2 text-sm font-semibold text-ink transition hover:bg-mist"
              >
                <UserIcon />
                <span className="hidden md:inline">
                  {isLoggedIn
                    ? customer?.name.split(" ")[0] ?? "My account"
                    : "Sign in"}
                </span>
              </Link>

              {/* Search toggle — mobile only; the full search lives in the header on desktop. */}
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-expanded={mobileSearchOpen}
                aria-label="Search products"
                className="rounded-full p-2 text-ink transition hover:bg-mist lg:hidden"
              >
                <SearchIcon />
              </button>

              {/* Cart icon with the live count badge (pops when it changes). */}
              <Link
                href="/cart"
                aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
                className="relative rounded-full p-2 text-ink transition hover:bg-mist"
              >
                <CartIcon />
                {count > 0 && (
                  <span
                    key={count}
                    className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-copper px-1 text-[11px] font-bold text-white"
                  >
                    {count}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Expandable search — mobile only. */}
          {mobileSearchOpen && (
            <form
              onSubmit={submitSearch}
              className="animate-fade-in border-t border-line px-4 py-3 lg:hidden"
              role="search"
            >
              <label htmlFor="header-search-mobile" className="sr-only">
                Search products
              </label>
              <input
                id="header-search-mobile"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products, brands, spares…"
                autoFocus
                className="w-full rounded-full border border-line bg-mist px-5 py-3 text-sm outline-none placeholder:text-slate focus:border-ink focus:bg-surface focus:ring-2 focus:ring-ink/10"
              />
            </form>
          )}
        </div>
    </header>
  );
}

export function MobileBottomNav() {
  const { count } = useCart();
  const pathname = usePathname();
  const bottomNav = [
    { href: "/", label: "Home", icon: <HomeIcon /> },
    { href: "/shop", label: "Shop", icon: <ShopIcon /> },
    { href: "/services", label: "Services", icon: <ServicesIcon /> },
    { href: "/about", label: "About", icon: <AboutIcon /> },
    { href: "/cart", label: "Cart", icon: <CartIcon /> },
  ];

  return (
    <nav
        className="z-40 shrink-0 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
        aria-label="Store"
      >
        <div className="grid grid-cols-5">
          {bottomNav.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${
                  active ? "text-copper" : "text-slate hover:text-ink"
                }`}
              >
                <span className="relative">
                  {item.icon}
                  {item.href === "/cart" && count > 0 && (
                    <span
                      key={count}
                      className="absolute -right-2 -top-1 inline-flex h-4 min-w-4 animate-pop items-center justify-center rounded-full bg-copper px-1 text-[10px] font-bold text-white"
                    >
                      {count}
                    </span>
                  )}
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
  );
}
