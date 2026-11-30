"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

/**
 * Shop chrome (header + footer) for every route except /admin*, where
 * the admin has its own full shell (sidebar / bottom nav) and the shop
 * header would clash with it. The admin login page also lives under
 * /admin, so it gets the same treatment.
 */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdmin) {
    return <main className="min-h-screen flex-1">{children}</main>;
  }

  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      {/* Spacer so the fixed mobile bottom nav never covers the footer. */}
      <div aria-hidden="true" className="h-16 shrink-0 sm:hidden" />
    </>
  );
}
