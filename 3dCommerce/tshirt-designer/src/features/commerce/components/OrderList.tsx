"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { OrderSummary, OrdersClient } from "../client";
import { formatINR } from "../lib/money";

export function OrderList({ client }: { client: Pick<OrdersClient, "orders"> }) {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);

  useEffect(() => {
    void client.orders().then(setOrders);
  }, [client]);

  if (orders === null) return <p className="meta py-10 text-neutral-400">Loading…</p>;

  if (orders.length === 0) {
    return (
      <div className="py-16">
        <h2 className="text-xl font-bold tracking-tight">No orders yet</h2>
        <p className="mt-2 text-sm text-neutral-500">
          Orders you place will show up here with live tracking.
        </p>
        <Link
          href="/configurator"
          className="mt-6 inline-flex h-12 items-center bg-black px-7 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          Start designing
        </Link>
      </div>
    );
  }
  const newestFirst = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
      {newestFirst.map((o) => (
        <li key={o.id}>
          <Link
            href={`/orders/${o.id}`}
            className="flex items-center justify-between gap-4 py-5 hover:bg-neutral-50"
          >
            <span className="text-sm font-semibold">{o.reference}</span>
            <span className="meta text-neutral-600">{o.status}</span>
            <span className="text-sm text-neutral-600">
              {o.itemCount} {o.itemCount === 1 ? "item" : "items"} · {formatINR(o.total)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
