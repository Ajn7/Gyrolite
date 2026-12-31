"use client";

import { CheckoutFlow } from "@/features/commerce/components/CheckoutFlow";
import { shop } from "@/features/commerce/browser";
import { useGuestBag } from "@/features/commerce/useGuestBag";
import { PageLoading } from "@/components/ui/PageLoading";

const newRequestId = () => crypto.randomUUID();

export default function CheckoutPage() {
  const bag = useGuestBag();
  if (!bag) return <PageLoading label="Loading checkout…" />;
  return (
    <>
      <span className="meta text-neutral-400">Checkout</span>
      <div className="mt-6">
        <CheckoutFlow client={shop} bag={bag} newRequestId={newRequestId} />
      </div>
    </>
  );
}
