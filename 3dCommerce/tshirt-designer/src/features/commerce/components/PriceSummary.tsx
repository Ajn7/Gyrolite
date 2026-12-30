"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Quote, QuoteClient } from "../client";
import { formatINR } from "../lib/money";
import { couponMessage } from "../lib/coupon";

export interface PriceSummaryProps {
  client: QuoteClient;
  onQuote: (quote: Quote) => void;
}

export function PriceSummary({ client, onQuote }: PriceSummaryProps) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const load = async (coupon: string) => {
    const next = await client.quote(coupon);
    setQuote(next);
    onQuote(next);
  };

  useEffect(() => {
    void load("");
    // Load once on mount; later loads happen on Apply.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apply = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await load(code.trim());
      setError("");
    } catch (err) {
      setError(couponMessage((err as Error).message));
    }
  };

  return (
    <aside className="h-fit border border-neutral-900 p-5">
      <h2 className="text-base font-bold tracking-tight">Price details</h2>
      <form onSubmit={apply} className="mt-4 flex gap-2">
        <label htmlFor="coupon-code" className="sr-only">
          Coupon code
        </label>
        <input
          id="coupon-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Coupon code"
          className="h-10 min-w-0 flex-1 border border-neutral-300 px-3 text-sm uppercase outline-none focus:border-neutral-900"
        />
        <button
          type="submit"
          className="h-10 border border-neutral-900 px-4 text-sm font-semibold hover:bg-neutral-900 hover:text-white"
        >
          Apply
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
      {quote?.coupon && (
        <div className="mt-2 flex items-center justify-between">
          <p className="text-sm font-semibold">{quote.coupon} applied</p>
          <button
            type="button"
            aria-label="Remove coupon"
            onClick={() => {
              setCode("");
              void load("");
            }}
            className="text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-red-600"
          >
            Remove
          </button>
        </div>
      )}
      {quote && (
        <dl className="mt-4 space-y-2 text-sm">
          <Row label="Subtotal" value={formatINR(quote.subtotal)} />
          {quote.discount > 0 && (
            <Row
              label="Discount"
              value={`−${formatINR(quote.discount)}`}
              testId="discount"
            />
          )}
          <Row label="Tax" value={formatINR(quote.tax)} />
          <Row label="Shipping" value={formatINR(quote.shipping)} />
          <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-bold">
            <dt>Total</dt>
            <dd data-testid="total">{formatINR(quote.total)}</dd>
          </div>
        </dl>
      )}
    </aside>
  );
}

function Row({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId?: string;
}) {
  return (
    <div className="flex justify-between">
      <dt className="text-neutral-600">{label}</dt>
      <dd data-testid={testId}>{value}</dd>
    </div>
  );
}
