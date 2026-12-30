"use client";

import { OrderList } from "@/features/commerce/components/OrderList";
import { shop } from "@/features/commerce/browser";
import { SignInGate } from "../SignInGate";

export default function OrdersPage() {
  return (
    <SignInGate>
      <h1 className="text-3xl font-bold tracking-tight">My orders</h1>
      <div className="mt-8">
        <OrderList client={shop} />
      </div>
    </SignInGate>
  );
}
