"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import type { createGuestBag } from "../lib/guestBag";

export interface BagLinkProps {
  bag: ReturnType<typeof createGuestBag>;
  /** Window event fired when the bag changes. */
  changeEvent: string;
}

const countOf = (bag: BagLinkProps["bag"]) =>
  bag.lines().reduce((n, l) => n + l.qty, 0) + bag.accountCount();

/** Header link to /bag with the guest bag's item count. */
export function BagLink({ bag, changeEvent }: BagLinkProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const refresh = () => setCount(countOf(bag));
    refresh();
    window.addEventListener(changeEvent, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(changeEvent, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [bag, changeEvent]);

  return (
    <Link
      href="/bag"
      aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}
      className="relative inline-flex h-9 w-9 items-center justify-center text-neutral-900 hover:bg-neutral-100"
    >
      <ShoppingBag className="h-5 w-5" aria-hidden />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center bg-black px-1 font-mono text-[10px] font-semibold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
