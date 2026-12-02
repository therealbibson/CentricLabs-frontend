import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm sm:flex-row sm:px-6">
        <p className="font-display text-base font-extrabold tracking-tight">
          CentricLabs
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-slate">
          <Link className="hover:text-ink" href="/shop">
            All products
          </Link>
          <Link className="hover:text-ink" href="/services">
            Services
          </Link>
          <Link className="hover:text-ink" href="/account">
            My account
          </Link>
          <a className="hover:text-ink" href="mailto:centurytech.it@gmail.com">
            centurytech.it@gmail.com
          </a>
        </nav>
        <p className="text-xs text-slate">© 2026 CentricLabs</p>
      </div>
    </footer>
  );
}
