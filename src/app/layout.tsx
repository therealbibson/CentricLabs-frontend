import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter, Manrope } from "next/font/google";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { ToastProvider } from "@/context/ToastContext";

// Type pairing — professional fonts for a business store (owner's brief):
// Manrope is the display face for headlines and prices; Inter is the body
// face. IBM Plex Mono is kept only for reference codes (order and quote
// references), where fixed-width figures are functional — prices now use
// Manrope, not mono, so the store reads like a shop, not a spec sheet.
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  // 400 is loaded for the "Labs" half of the logo wordmark (weight 400);
  // the rest of the site uses 500/700/800.
  weight: ["400", "500", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://centric-labs-frontend.vercel.app"),
  title: "Centric Labs — Technology Products & Digital Services",
  description:
    "Centric Labs supplies phones, laptops, accessories, spares and gadgets, and provides software development, IT consulting, web applications and mobile applications.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Centric Labs — Technology Products & Digital Services",
    description:
      "Phones, laptops and gadgets — plus websites, apps, software and IT consulting for businesses.",
    url: "/",
    siteName: "Centric Labs",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Centric Labs — Technology Products & Digital Services",
    description:
      "Phones, laptops and gadgets — plus websites, apps, software and IT consulting for businesses.",
  },
};

// The shop fetches live catalogue data from the backend API and the header
// reads the cart / current route on the client, so pages are rendered on
// demand instead of being statically prerendered at build time.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${inter.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-mist font-sans text-ink">
        <AuthProvider>
          <CartProvider>
            <ToastProvider>
              <SiteChrome>{children}</SiteChrome>
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
