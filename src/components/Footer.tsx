"use client";

import Link from "next/link";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";

const exploreLinks = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const serviceLinks = [
  "Software development",
  "IT consulting",
  "Web applications",
  "Mobile applications",
];

export default function Footer() {
  const { isLoggedIn, loading, logout } = useAuth();

  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo className="h-8 w-auto" />
          <p className="mt-5 max-w-sm text-sm leading-6 text-slate">
            Technology products and digital services under one roof — phones,
            laptops, accessories and gadgets, plus software, websites and
            mobile applications for businesses.
          </p>
          <a
            className="mt-5 inline-block break-all font-semibold text-ink hover:text-copper"
            href="mailto:centurytech.it@gmail.com"
          >
            centurytech.it@gmail.com
          </a>
        </div>

        <nav className="md:col-span-2" aria-label="Explore Centric Labs">
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wide">
            Explore
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate">
            {exploreLinks.map((item) => (
              <li key={item.href}>
                <Link className="hover:text-ink" href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wide">
            Services
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate">
            {serviceLinks.map((item) => (
              <li key={item}>
                <Link className="hover:text-ink" href="/services">
                  {item}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <nav className="md:col-span-2" aria-label="Customer account">
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wide">
            Account
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate">
            {isLoggedIn ? (
              <>
                <li>
                  <Link className="hover:text-ink" href="/account">
                    My account
                  </Link>
                </li>
                <li>
                  <Link
                    className="hover:text-ink"
                    href="/account?section=orders"
                  >
                    My orders
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-ink" href="/cart">
                    Cart
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    className="hover:text-ink"
                    onClick={logout}
                  >
                    Sign out
                  </button>
                </li>
              </>
            ) : loading ? (
              <li>
                <Link className="hover:text-ink" href="/cart">
                  Cart
                </Link>
              </li>
            ) : (
              <>
                <li>
                  <Link className="hover:text-ink" href="/auth/login">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-ink" href="/auth/register">
                    Create account
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-ink" href="/cart">
                    Cart
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 Centric Labs</p>
          <p>Phones · Laptops · Gadgets · Software · IT Consulting</p>
        </div>
      </div>
    </footer>
  );
}
