"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type { StorefrontPrice } from "../client";
import { formatINR } from "../lib/money";
import { MAX_QTY } from "../lib/guestBag";

/** A bag line as the bag screen shows it (guest or account bag). */
export interface BagViewLine {
  key: string;
  name: string;
  size: string;
  color: string;
  qty: number;
}

export interface BagViewProps {
  lines: BagViewLine[];
  price: StorefrontPrice | null;
  onQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  onCheckout: () => void;
}

const QTY_OPTIONS = Array.from({ length: MAX_QTY }, (_, i) => i + 1);

export function BagView({
  lines,
  price,
  onQty,
  onRemove,
  onCheckout,
}: BagViewProps) {
  if (lines.length === 0) {
    return (
      <section className="flex flex-col items-start py-16">
        <span className="meta text-neutral-400">00 items</span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          Your bag is empty
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Design a tee and add it to your bag to check out.
        </p>
        <Link
          href="/configurator"
          className="mt-6 inline-flex h-12 items-center bg-black px-7 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          Start designing
        </Link>
      </section>
    );
  }
  const items = lines.reduce((n, l) => n + l.qty, 0);
  return (
    <section className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
        {lines.map((line) => (
          <li key={line.key} className="flex items-start gap-4 py-5">
            <span
              aria-hidden
              className="h-20 w-20 shrink-0 ring-1 ring-black/10"
              style={{ backgroundColor: line.color }}
            />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold">{line.name}</h2>
              <p className="meta mt-1 text-neutral-500">Size {line.size}</p>
              <select
                aria-label={`Quantity for ${line.name}`}
                value={line.qty}
                onChange={(e) => onQty(line.key, Number(e.target.value))}
                className="mt-3 h-9 border border-neutral-300 bg-white px-2 text-sm"
              >
                {QTY_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    Qty {n}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={`Remove ${line.name}`}
                onClick={() => onRemove(line.key)}
                className="ml-4 text-xs font-semibold uppercase tracking-wide text-neutral-500 underline-offset-4 hover:text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
            {price && (
              <span data-testid="line-price" className="text-sm font-semibold">
                {formatINR(price.unitPrice * line.qty)}
              </span>
            )}
          </li>
        ))}
      </ul>
      <aside className="h-fit border border-neutral-900 p-5">
        <h2 className="text-base font-bold tracking-tight">Price details</h2>
        {price && (
          <dl className="mt-4 flex justify-between text-sm">
            <dt>
              Subtotal ({items} {items === 1 ? "item" : "items"})
            </dt>
            <dd data-testid="bag-subtotal" className="font-semibold">
              {formatINR(price.unitPrice * items)}
            </dd>
          </dl>
        )}
        <p className="mt-2 text-xs text-neutral-500">
          Shipping, tax and coupons are applied at checkout.
        </p>
        <Button size="lg" className="mt-5 w-full" onClick={onCheckout}>
          Place order
        </Button>
      </aside>
    </section>
  );
}
