"use client";

import { useRouter } from "next/navigation";
import { BagScreen } from "@/features/commerce/components/BagScreen";
import { shop } from "@/features/commerce/browser";
import { useGuestBag } from "@/features/commerce/useGuestBag";

export default function BagPage() {
  const router = useRouter();
  const bag = useGuestBag();
  if (!bag) return null;
  return <BagScreen client={shop} bag={bag} onCheckout={() => router.push("/checkout")} />;
}
