"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import AdminBell from "@/components/AdminBell";
import {
  AdminWordmark,
  IconArrowLeft,
  IconBox,
  IconClipboard,
  IconFile,
  IconGrid,
  IconLogout,
  IconSettings,
  IconUsers,
} from "@/components/admin-ui";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: IconGrid },
  { href: "/admin/products", label: "Products", icon: IconBox },
  { href: "/admin/orders", label: "Orders", icon: IconClipboard },
  { href: "/admin/users", label: "Customers", icon: IconUsers },
  { href: "/admin/quotes", label: "Quotes", icon: IconFile },
  { href: "/admin/settings", label: "Settings", icon: IconSettings },
];

/**
 * Guard + shell for the protected admin pages. There is no separate
 * admin login: the guard is the customer session (AuthContext). Not
 * signed in -> the normal sign-in page; signed in but neither an
 * admin nor a super admin -> a plain "no admin access" screen (never
 * a redirect loop); an admin or super admin customer sees the
 * dashboard.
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
  const { customer, isLoggedIn, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !isLoggedIn) {
      router.replace("/auth/login");
    }
  }, [loading, isLoggedIn, router]);

  function logOut() {
    logout();
    router.replace("/");
  }

  if (loading) {
    return (
      <p className="mx-auto max-w-6xl p-10 text-slate">
        Checking your account…
      </p>
    );
  }

  if (!isLoggedIn || !customer) {
    // Redirecting to sign-in (see the effect above).
    return null;
  }

  if (customer.role !== "admin" && customer.role !== "super_admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist px-4 py-16 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
          <p className="font-display text-2xl font-extrabold tracking-tight">
            You do not have admin access
          </p>
          <p className="mt-2 text-sm leading-6 text-slate">
            This area is for Centric Labs admins. You are signed in as{" "}
            <span className="font-semibold text-ink">{customer.name}</span> —
            if you should be an admin, ask a super admin to promote
            your account, then come back.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/shop"
              className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink/90"
            >
              Back to the shop
            </Link>
            <Link
              href="/account"
              className="rounded-full border border-line px-6 py-3 text-sm font-semibold transition hover:border-ink"
            >
              My account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <div className="min-h-dvh bg-mist lg:flex lg:min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex items-start justify-between gap-2 px-5 pb-6 pt-7">
          <Link href="/admin" aria-label="Centric Labs admin dashboard">
            <AdminWordmark />
          </Link>
          <AdminBell />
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
        <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-line bg-surface/95 px-3 py-2.5 backdrop-blur sm:px-4 lg:hidden">
          <div className="flex min-w-0 items-center gap-1">
            <Link
              href="/shop"
              aria-label="Back to store"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate transition hover:bg-mist hover:text-ink"
            >
              <IconArrowLeft className="h-5 w-5" />
            </Link>
            <Link href="/admin" aria-label="Centric Labs admin dashboard">
              <AdminWordmark compact />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <AdminBell />
            <button
              type="button"
              onClick={logOut}
              className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-slate transition hover:border-ink hover:text-ink"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-12 lg:pt-10">
          {children}
        </main>

        {/* Mobile bottom navigation */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
          aria-label="Admin"
        >
          <ul className="grid grid-cols-6">
            {NAV.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition ${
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
