"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_CONTACT_SETTINGS,
  fetchContactSettings,
  type ContactSettings,
} from "@/lib/api";
import { phoneHref, socialHref, whatsappHref } from "@/lib/contact";
import { contactIcons } from "@/components/contact-icons";

export default function ContactDetails() {
  const [contact, setContact] = useState<ContactSettings>(
    DEFAULT_CONTACT_SETTINGS,
  );

  useEffect(() => {
    void fetchContactSettings().then(setContact);
  }, []);

  const socials = [
    {
      label: "Instagram",
      value: contact.instagram,
      href: socialHref(contact.instagram, "https://instagram.com"),
    },
    {
      label: "Facebook",
      value: contact.facebook,
      href: socialHref(contact.facebook, "https://facebook.com"),
    },
    {
      label: "X",
      value: contact.x,
      href: socialHref(contact.x, "https://x.com"),
    },
    {
      label: "LinkedIn",
      value: contact.linkedin,
      href: socialHref(contact.linkedin, "https://linkedin.com/company"),
    },
    {
      label: "Telegram",
      value: contact.telegram,
      href: socialHref(contact.telegram, "https://t.me"),
    },
  ].filter((item) => item.value.trim() && item.href);

  const cards = [
    contact.email && {
      label: "Email",
      value: contact.email,
      href: `mailto:${contact.email}`,
      action: "Send email",
    },
    contact.phone && {
      label: "Phone",
      value: contact.phone,
      href: phoneHref(contact.phone),
      action: "Call us",
    },
    contact.whatsapp && {
      label: "WhatsApp",
      value: contact.whatsapp,
      href: whatsappHref(contact.whatsapp),
      action: "Chat on WhatsApp",
    },
    contact.address && {
      label: "Address",
      value: contact.address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`,
      action: "Open in Maps",
    },
    contact.openingHours && {
      label: "Opening hours",
      value: contact.openingHours,
      href: undefined,
      action: undefined,
    },
  ].filter(Boolean) as Array<{
    label: string;
    value: string;
    href?: string;
    action?: string;
  }>;

  return (
    <div className="mt-8">
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl bg-mist p-6">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-copper shadow-sm">
                {contactIcons[card.label]}
              </span>
              <p className="text-sm font-semibold text-slate">{card.label}</p>
            </div>
            {card.href ? (
              <a
                href={card.href}
                target={card.href.startsWith("http") ? "_blank" : undefined}
                rel={card.href.startsWith("http") ? "noreferrer" : undefined}
                className="mt-3 block break-words font-display text-xl font-extrabold text-ink hover:text-copper"
              >
                {card.value}
              </a>
            ) : (
              <p className="mt-3 break-words font-display text-xl font-extrabold text-ink">
                {card.value}
              </p>
            )}
            {card.action && card.href && (
              <a
                href={card.href}
                target={card.href.startsWith("http") ? "_blank" : undefined}
                rel={card.href.startsWith("http") ? "noreferrer" : undefined}
                className="mt-3 inline-block text-sm font-semibold text-copper hover:underline"
              >
                {card.action} →
              </a>
            )}
          </div>
        ))}
      </div>

      {socials.length > 0 && (
        <div className="mt-4 rounded-2xl bg-mist p-6">
          <p className="text-sm font-semibold text-slate">Follow Centric Labs</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:border-copper hover:text-copper [&_svg]:h-[18px] [&_svg]:w-[18px]"
              >
                {contactIcons[social.label]}
                {social.label}
              </a>
            ))}
          </div>
        </div>
      )}

      <p className="mt-4 text-sm leading-6 text-slate">
        Include your order reference if your message is about an order. Quote
        requests are normally answered within one business day.
      </p>
    </div>
  );
}
