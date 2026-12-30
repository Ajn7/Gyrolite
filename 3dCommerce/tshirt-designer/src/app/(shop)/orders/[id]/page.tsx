"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { OrderDetailView } from "@/features/commerce/components/OrderDetailView";
import { shop } from "@/features/commerce/browser";
import type { OrderDetail } from "@/features/commerce/client";
import { SignInGate } from "../../SignInGate";

function Detail({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderDetail | null | undefined>(undefined);
  useEffect(() => {
    shop.order(id).then(setOrder, () => setOrder(null));
  }, [id]);
  if (order === undefined) return null;
  if (!order)
    return (
      <div>
        <h1 className="text-2xl font-bold">Order not found</h1>
        <Link href="/orders" className="mt-4 inline-block underline">
          Back to my orders
        </Link>
      </div>
    );
  return <OrderDetailView order={order} />;
}

export default function OrderPage({ params }: { params: { id: string } }) {
  return (
    <SignInGate>
      <Link href="/orders" className="meta text-neutral-500 hover:text-neutral-900">
        ← My orders
      </Link>
      <div className="mt-6">
        <Detail id={params.id} />
      </div>
    </SignInGate>
  );
}
