import Link from "next/link";
import { HeaderBag } from "@/features/commerce/HeaderBag";

export function ShopHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-rule bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="text-sm font-bold uppercase tracking-[0.18em]">
          GYROLITe
        </Link>
        <nav className="flex items-center gap-6 text-[13px] font-medium text-neutral-500">
          <Link href="/configurator" className="hidden hover:text-neutral-900 sm:inline">
            Studio
          </Link>
          <Link href="/orders" className="hover:text-neutral-900">
            Orders
          </Link>
          <HeaderBag />
        </nav>
      </div>
    </header>
  );
}
