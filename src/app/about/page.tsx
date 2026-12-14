import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Centric Labs — Technology Products & Digital Services",
  description:
    "Centric Labs supplies phones, laptops, accessories, spares and gadgets, and builds software, websites and mobile applications for businesses.",
};

const offerings = [
  {
    title: "Technology products",
    text: "Phones, laptops, computers, accessories, spares, gadgets and general technology goods — selected, tested and supported after purchase.",
    href: "/shop",
    action: "Shop products",
  },
  {
    title: "Software & digital services",
    text: "Software development, IT consulting, websites, online stores and mobile applications designed around how your business actually works.",
    href: "/services",
    action: "Explore services",
  },
];

const principles = [
  {
    title: "Practical technology",
    text: "We focus on tools that solve a real problem, not technology for its own sake.",
  },
  {
    title: "Clear pricing",
    text: "Product prices are shown in the store, and service work is quoted before a project begins.",
  },
  {
    title: "Support after delivery",
    text: "Whether you buy a device or commission a product, you can reach the same team for help afterwards.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="animate-fade-up rounded-3xl border border-line bg-surface px-6 py-12 shadow-sm sm:px-10 lg:px-14 lg:py-16">
        <p className="text-sm font-semibold text-copper">About Centric Labs</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">
          Technology products and digital services, under one roof.
        </h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-slate">
          Centric Labs helps individuals and businesses buy dependable
          technology and build useful digital products. We supply phones,
          laptops, accessories, spares and gadgets, and we provide software
          development, IT consulting, web applications and mobile
          applications.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/shop"
            className="rounded-full bg-copper px-6 py-3 font-semibold text-white transition hover:bg-copper/90"
          >
            Shop products
          </Link>
          <Link
            href="/services"
            className="rounded-full border border-line bg-surface px-6 py-3 font-semibold transition hover:border-ink"
          >
            Request a service quote
          </Link>
        </div>
      </section>

      <section className="py-14" aria-labelledby="what-we-do">
        <h2
          id="what-we-do"
          className="font-display text-3xl font-extrabold tracking-tight"
        >
          What we do
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {offerings.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
            >
              <span aria-hidden="true" className="block h-0.5 w-8 bg-copper" />
              <h3 className="mt-5 font-display text-2xl font-extrabold">
                {item.title}
              </h3>
              <p className="mt-3 leading-7 text-slate">{item.text}</p>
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

      <section
        className="rounded-3xl border border-line bg-surface px-6 py-10 shadow-sm sm:px-10"
        aria-labelledby="how-we-work"
      >
        <h2
          id="how-we-work"
          className="font-display text-3xl font-extrabold tracking-tight"
        >
          How we work
        </h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {principles.map((item) => (
            <div key={item.title}>
              <span aria-hidden="true" className="block h-0.5 w-8 bg-copper" />
              <h3 className="mt-4 font-display text-lg font-bold">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-14 text-center">
        <h2 className="font-display text-3xl font-extrabold tracking-tight">
          Need a device, a website, or an app?
        </h2>
        <p className="mx-auto mt-3 max-w-2xl leading-7 text-slate">
          Browse the store for products, or tell us about your project and we
          will respond with the next step.
        </p>
        <Link
          href="/contact"
          className="mt-7 inline-block rounded-full bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink/90"
        >
          Contact Centric Labs
        </Link>
      </section>
    </div>
  );
}
