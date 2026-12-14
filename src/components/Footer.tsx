"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import {
  DEFAULT_CONTACT_SETTINGS,
  fetchContactSettings,
  type ContactSettings,
} from "@/lib/api";
import { phoneHref, socialHref, whatsappHref } from "@/lib/contact";
import { contactIcons } from "@/components/contact-icons";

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
  const [contact, setContact] = useState<ContactSettings>(
    DEFAULT_CONTACT_SETTINGS,
  );

  useEffect(() => {
    void fetchContactSettings().then(setContact);
  }, []);

  const socials = [
    { label: "Instagram", href: socialHref(contact.instagram, "https://instagram.com") },
    { label: "Facebook", href: socialHref(contact.facebook, "https://facebook.com") },
    { label: "X", href: socialHref(contact.x, "https://x.com") },
    { label: "LinkedIn", href: socialHref(contact.linkedin, "https://linkedin.com/company") },
    { label: "Telegram", href: socialHref(contact.telegram, "https://t.me") },
  ].filter((item) => item.href);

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
          <div className="mt-5 space-y-2.5 text-sm [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:shrink-0 [&_svg]:text-copper">
            {contact.email && (
              <a
                className="flex items-center gap-2.5 break-all font-semibold text-ink hover:text-copper"
                href={`mailto:${contact.email}`}
              >
                {contactIcons.Email}
                {contact.email}
              </a>
            )}
            {contact.phone && (
              <a
                className="flex items-center gap-2.5 font-semibold text-ink hover:text-copper"
                href={phoneHref(contact.phone)}
              >
                {contactIcons.Phone}
                {contact.phone}
              </a>
            )}
            {contact.whatsapp && (
              <a
                className="flex items-center gap-2.5 font-semibold text-ink hover:text-copper"
                href={whatsappHref(contact.whatsapp)}
                target="_blank"
                rel="noreferrer"
              >
                {contactIcons.WhatsApp}
                WhatsApp: {contact.whatsapp}
              </a>
            )}
            {contact.address && (
              <p className="flex max-w-sm items-start gap-2.5 leading-6 text-slate [&_svg]:mt-0.5">
                {contactIcons.Address}
                {contact.address}
              </p>
            )}
            {contact.openingHours && (
              <p className="flex items-center gap-2.5 text-slate">
                {contactIcons["Opening hours"]}
                {contact.openingHours}
              </p>
            )}
            {socials.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Centric Labs on ${social.label}`}
                    title={social.label}
                    className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition hover:border-copper hover:text-copper"
                  >
                    {contactIcons[social.label]}
                  </a>
                ))}
              </div>
            )}
          </div>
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
