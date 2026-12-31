"use client";

import { useRouter } from "next/navigation";
import { BagScreen } from "@/features/commerce/components/BagScreen";
import { shop } from "@/features/commerce/browser";
import { useGuestBag } from "@/features/commerce/useGuestBag";
import { PageLoading } from "@/components/ui/PageLoading";

export default function BagPage() {
  const router = useRouter();
  const bag = useGuestBag();
  if (!bag) return <PageLoading label="Loading your bag…" />;
  return <BagScreen client={shop} bag={bag} onCheckout={() => router.push("/checkout")} />;
}
