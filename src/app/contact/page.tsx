import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact Centric Labs — Products, Orders & Service Enquiries",
  description:
    "Contact Centric Labs about phones, laptops, gadgets, orders, software development, IT consulting, websites and mobile applications.",
};

const routes = [
  {
    title: "Buy a product",
    text: "Browse phones, laptops, accessories, spares and gadgets in the online store.",
    href: "/shop",
    action: "Go to the shop",
  },
  {
    title: "Start a project",
    text: "Tell us about the website, online store, software or mobile app you want to build.",
    href: "/services#quote-form",
    action: "Request a quote",
  },
  {
    title: "Manage an order",
    text: "Sign in to view your orders, saved addresses, notifications and account settings.",
    href: "/account",
    action: "Open my account",
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="animate-fade-up rounded-3xl border border-line bg-surface px-6 py-12 shadow-sm sm:px-10 lg:px-14 lg:py-16">
        <p className="text-sm font-semibold text-copper">Contact Centric Labs</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">
          How can we help?
        </h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-slate">
          Ask about a product, an existing order, or a software project. For
          service enquiries, the quote form gives us the details we need to
          respond with a clear next step.
        </p>

        <div className="mt-8 rounded-2xl bg-mist p-6">
          <p className="text-sm font-semibold text-slate">Email</p>
          <a
            href="mailto:centurytech.it@gmail.com"
            className="mt-1 block break-all font-display text-xl font-extrabold text-ink hover:text-copper sm:text-2xl"
          >
            centurytech.it@gmail.com
          </a>
          <p className="mt-3 text-sm leading-6 text-slate">
            Include your order reference if your message is about an order.
            Quote requests are normally answered within one business day.
          </p>
        </div>
      </section>

      <section className="py-14" aria-labelledby="contact-options">
        <h2
          id="contact-options"
          className="font-display text-3xl font-extrabold tracking-tight"
        >
          Choose the right route
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {routes.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-line bg-surface p-6 shadow-sm"
            >
              <span aria-hidden="true" className="block h-0.5 w-8 bg-copper" />
              <h3 className="mt-5 font-display text-xl font-extrabold">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate">{item.text}</p>
              <Link
                href={item.href}
                className="mt-6 inline-block font-semibold text-copper hover:underline"
              >
                {item.action} →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-3xl bg-ink px-6 py-10 text-white sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">
              Have a project in mind?
            </h2>
            <p className="mt-2 max-w-2xl leading-7 text-white/75">
              Share the goal, the features you need, and your timeline. We
              will review it and send a quote.
            </p>
          </div>
          <Link
            href="/services#quote-form"
            className="rounded-full bg-white px-6 py-3 font-semibold text-ink transition hover:bg-mist"
          >
            Request a quote
          </Link>
        </div>
      </section>
    </div>
  );
}
