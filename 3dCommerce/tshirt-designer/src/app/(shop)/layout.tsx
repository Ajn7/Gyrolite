import type { ReactNode } from "react";
import { ShopHeader } from "./ShopHeader";

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-white text-neutral-900">
      <ShopHeader />
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">{children}</main>
    </div>
  );
}
