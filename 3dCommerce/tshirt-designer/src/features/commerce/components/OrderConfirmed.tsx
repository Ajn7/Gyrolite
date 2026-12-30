"use client";

import Link from "next/link";
import type { OrderSummary } from "../client";
import { formatINR } from "../lib/money";

export function OrderConfirmed({ order }: { order: OrderSummary }) {
  return (
    <section className="mx-auto max-w-xl py-16 text-center">
      <span className="meta text-neutral-400">Payment received</span>
      <h1 className="mt-4 text-4xl font-bold tracking-tight">Order placed</h1>
      <p className="mt-3 text-sm text-neutral-600">Order {order.reference}</p>
      <p className="mt-1 text-sm text-neutral-500">
        {order.itemCount} {order.itemCount === 1 ? "item" : "items"} ·{" "}
        {formatINR(order.total)} paid. We&apos;ll text you when it ships.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          href={`/orders/${order.id}`}
          className="inline-flex h-12 items-center bg-black px-7 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          Track order
        </Link>
        <Link
          href="/configurator"
          className="inline-flex h-12 items-center border border-neutral-900 px-7 text-sm font-semibold hover:bg-neutral-900 hover:text-white"
        >
          Design another
        </Link>
      </div>
    </section>
  );
}
