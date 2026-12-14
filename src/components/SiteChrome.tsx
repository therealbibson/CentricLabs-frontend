"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import Header, { MobileBottomNav } from "@/components/Header";
import Footer from "@/components/Footer";

/**
 * Hybrid chrome chosen for Centric Labs:
 * - Phones get mobile-app UX: compact header, one screen at a time with
 *   internal scrolling, bottom tab navigation, and no footer.
 * - Larger screens get the normal website layout: sticky header,
 *   page scrolling, and the full company footer.
 * Admin routes keep their own shell.
 */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;

    const hash = window.location.hash;
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }

    main.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  if (isAdmin) {
    return (
      <main
        id="app-scroll"
        ref={mainRef}
        className="h-dvh flex-1 touch-pan-y overflow-y-auto overscroll-contain lg:h-auto lg:min-h-screen lg:overflow-visible"
      >
        {children}
      </main>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden sm:block sm:h-auto sm:min-h-screen sm:overflow-visible">
      <Header />
      <main
        id="app-scroll"
        ref={mainRef}
        className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain sm:overflow-visible"
      >
        {children}
      </main>
      <div className="hidden sm:block">
        <Footer />
      </div>
      <MobileBottomNav />
    </div>
  );
}
