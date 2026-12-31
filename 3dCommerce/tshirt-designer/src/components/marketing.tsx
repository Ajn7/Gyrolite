"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useScrolled } from "@/components/motion";

/** Shared glass header for the marketing pages (About / FAQ / Contact). */
export function MarketingHeader() {
  const scrolled = useScrolled(8);
  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled ? "glass border-b border-black/5" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="text-sm font-bold uppercase tracking-[0.2em]">
          GYROLITe
        </Link>
        <nav className="hidden items-center gap-8 text-[13px] font-medium text-[#6e6e73] sm:flex">
          <Link href="/about" className="transition-colors hover:text-black">
            About
          </Link>
          <Link href="/faq" className="transition-colors hover:text-black">
            FAQ
          </Link>
          <Link href="/contact" className="transition-colors hover:text-black">
            Contact
          </Link>
        </nav>
        <Link href="/configurator">
          <Button
            variant="accent"
            size="sm"
            className="rounded-full px-5 transition-all hover:scale-[1.03] active:scale-95"
          >
            Create your shirt
          </Button>
        </Link>
      </div>
    </header>
  );
}

/** Shared footer for the marketing pages. */
export function MarketingFooter() {
  return (
    <footer className="border-t border-black/10 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-4">
          <span className="text-sm font-bold uppercase tracking-[0.2em]">
            GYROLITe
          </span>
          <span className="meta text-[#a1a1a6]">3D apparel designer</span>
        </div>
        <nav
          aria-label="Studio information"
          className="flex flex-wrap gap-6 text-sm text-[#6e6e73]"
        >
          <Link href="/about" className="transition-colors hover:text-black">
            About
          </Link>
          <Link href="/faq" className="transition-colors hover:text-black">
            FAQ
          </Link>
          <Link href="/contact" className="transition-colors hover:text-black">
            Contact
          </Link>
          <Link
            href="/configurator"
            className="transition-colors hover:text-black"
          >
            Studio
          </Link>
        </nav>
      </div>
    </footer>
  );
}
