"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { clearAdminToken, getAdminToken } from "@/lib/admin";
import {
  AdminWordmark,
  IconBox,
  IconClipboard,
  IconFile,
  IconGrid,
  IconLogout,
  IconUsers,
} from "@/components/admin-ui";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: IconGrid },
  { href: "/admin/products", label: "Products", icon: IconBox },
  { href: "/admin/orders", label: "Orders", icon: IconClipboard },
  { href: "/admin/users", label: "Customers", icon: IconUsers },
  { href: "/admin/quotes", label: "Quotes", icon: IconFile },
];

/**
 * Guard + shell for the protected admin pages. Redirects to /admin/login
 * when there is no admin token in localStorage.
 *
 * Layout follows the approved admin mockups: a white sidebar on desktop
 * (wordmark, nav with a copper left bar on the active item, View store +
 * Log out at the bottom) and a compact top bar with a fixed bottom
 * navigation on mobile. The shop header/footer are hidden on /admin
 * routes (see SiteChrome) so the admin has its own full shell.
 */
export default function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    setReady(true);
  }, [router]);

  function logOut() {
    clearAdminToken();
    router.replace("/admin/login");
  }

  if (!ready) {
    return (
      <p className="mx-auto max-w-6xl p-10 text-slate">
        Checking admin login…
      </p>
    );
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-mist lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-5 pb-6 pt-7">
          <Link href="/admin" aria-label="CentricLabs admin dashboard">
            <AdminWordmark />
          </Link>
        </div>

        <nav className="flex-1 px-3" aria-label="Admin">
          <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-slate">
            MENU
          </p>
          <ul className="space-y-1">
            {NAV.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex items-center gap-3 rounded-r-lg px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? "bg-copper/10 text-copper"
                        : "text-slate hover:bg-mist hover:text-ink"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-1 rounded-full bg-copper"
                      />
                    )}
                    <Icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-line p-3">
          <Link
            href="/shop"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate transition hover:bg-mist hover:text-ink"
          >
            <IconBox className="h-5 w-5" />
            View store
          </Link>
          <button
            type="button"
            onClick={logOut}
            className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate transition hover:bg-mist hover:text-ink"
          >
            <IconLogout className="h-5 w-5" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
          <Link href="/admin" aria-label="CentricLabs admin dashboard">
            <AdminWordmark compact />
          </Link>
          <button
            type="button"
            onClick={logOut}
            className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-slate transition hover:border-ink hover:text-ink"
          >
            Log out
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-8 sm:px-6 lg:pb-12 lg:pt-10">
          {children}
        </main>

        {/* Mobile bottom navigation */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface lg:hidden"
          aria-label="Admin"
        >
          <ul className="grid grid-cols-5">
            {NAV.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-semibold transition ${
                      active ? "text-copper" : "text-slate hover:text-ink"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
