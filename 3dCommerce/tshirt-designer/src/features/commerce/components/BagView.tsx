"use client";

import Link from "next/link";
import { Loader2, Lock } from "lucide-react";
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
  /** Rendered design preview, when the design is available in this browser. */
  preview?: string | null;
  /** Where clicking the line opens the design for editing, when known. */
  href?: string;
}

export interface BagViewProps {
  lines: BagViewLine[];
  price: StorefrontPrice | null;
  onQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  onCheckout: () => void;
  /** Key of a line whose quantity/removal is currently being saved. */
  pendingKey?: string | null;
  /** True while the checkout button's action is in flight. */
  checkingOut?: boolean;
}

const QTY_OPTIONS = Array.from({ length: MAX_QTY }, (_, i) => i + 1);

/**
 * The line's design preview (falling back to a plain colour swatch), linked to
 * the editor when the design is available in this browser.
 */
function LineThumb({ line }: { line: BagViewLine }) {
  const inner = line.preview ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={line.preview}
      alt={line.name}
      className="h-full w-full object-contain"
    />
  ) : (
    <span
      aria-hidden
      className="block h-full w-full"
      style={{ backgroundColor: line.color }}
    />
  );
  const frame =
    "block h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-black/10 transition-transform duration-500 hover:scale-[1.03]";
  return line.href ? (
    <Link href={line.href} aria-label={`Edit ${line.name}`} className={frame}>
      {inner}
    </Link>
  ) : (
    <span className={frame}>{inner}</span>
  );
}

export function BagView({
  lines,
  price,
  onQty,
  onRemove,
  onCheckout,
  pendingKey = null,
  checkingOut = false,
}: BagViewProps) {
  if (lines.length === 0) {
    return (
      <section className="anim-fade-up flex flex-col items-start py-16">
        <span className="meta text-neutral-400">00 items</span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Your bag is empty
        </h1>
        <p className="mt-2 max-w-sm text-sm text-neutral-500">
          Design a tee and add it to your bag to check out.
        </p>
        <Link
          href="/configurator"
          className="group mt-6 inline-flex h-12 items-center gap-2 bg-black px-7 text-sm font-semibold text-white transition hover:bg-neutral-800"
        >
          Start designing
          <span
            aria-hidden
            className="transition-transform duration-300 group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
      </section>
    );
  }
  const items = lines.reduce((n, l) => n + l.qty, 0);
  return (
    <>
      <div className="anim-fade-up mb-8 flex items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <span className="meta text-neutral-400">
            {String(items).padStart(2, "0")} {items === 1 ? "item" : "items"}
          </span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Your bag
          </h1>
        </div>
        <Link
          href="/configurator"
          className="hidden text-sm font-semibold underline underline-offset-4 transition hover:text-neutral-500 sm:inline"
        >
          Keep designing
        </Link>
      </div>
      <section className="grid gap-10 lg:grid-cols-[1fr_340px] lg:items-start">
        <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
          {lines.map((line, i) => {
            const pending = pendingKey === line.key;
            return (
              <li
                key={line.key}
                aria-busy={pending || undefined}
                className="anim-fade-up flex items-start gap-4 py-5"
                style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}
              >
                <LineThumb line={line} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold">
                    {line.href ? (
                      <Link
                        href={line.href}
                        className="underline-offset-4 hover:underline"
                      >
                        {line.name}
                      </Link>
                    ) : (
                      line.name
                    )}
                  </h2>
                  <p className="meta mt-1 text-neutral-500">Size {line.size}</p>
              <select
                aria-label={`Quantity for ${line.name}`}
                value={line.qty}
                disabled={pending}
                onChange={(e) => onQty(line.key, Number(e.target.value))}
                className="mt-3 h-9 border border-neutral-300 bg-white px-2 text-sm disabled:opacity-50"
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
                disabled={pending}
                className="ml-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-neutral-500 underline-offset-4 hover:text-red-600 hover:underline disabled:opacity-50"
              >
                {pending && (
                  <Loader2 aria-hidden className="h-3 w-3 animate-spin" />
                )}
                Remove
              </button>
            </div>
            {price && (
              <span data-testid="line-price" className="text-sm font-semibold">
                {formatINR(price.unitPrice * line.qty)}
              </span>
            )}
          </li>
          );
        })}
      </ul>
        <aside className="anim-fade-up h-fit border border-neutral-900 p-6 lg:sticky lg:top-24" style={{ animationDelay: "120ms" }}>
          <h2 className="text-base font-bold tracking-tight">Price details</h2>
          {price && (
            <dl className="mt-4 flex items-baseline justify-between">
              <dt className="text-sm text-neutral-600">
                Subtotal ({items} {items === 1 ? "item" : "items"})
              </dt>
              <dd
                data-testid="bag-subtotal"
                className="text-lg font-bold tracking-tight"
              >
                {formatINR(price.unitPrice * items)}
              </dd>
            </dl>
          )}
          <p className="mt-2 text-xs text-neutral-500">
            Shipping, tax and coupons are applied at checkout.
          </p>
          <Button
            size="lg"
            className="mt-5 w-full"
            onClick={onCheckout}
            loading={checkingOut}
          >
            Place order
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-wide text-neutral-400">
            <Lock aria-hidden className="h-3 w-3" />
            Secure checkout
          </p>
        </aside>
      </section>
    </>
  );
}
