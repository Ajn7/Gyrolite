"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { PaymentClient, Quote, SavedAddress } from "../client";
import { formatINR } from "../lib/money";

export interface PaymentStepProps {
  client: PaymentClient;
  quote: Quote;
  address: SavedAddress;
  /** Idempotency key generator; one key is reused for retries of the same checkout. */
  newRequestId: () => string;
  onPaid: (orderId: string) => void;
}

const PAYMENT_FAILED =
  "Payment didn't go through. If money was deducted, it will be refunded automatically.";

export function PaymentStep({
  client,
  quote,
  address,
  newRequestId,
  onPaid,
}: PaymentStepProps) {
  // One idempotency key per checkout: retries return the same order.
  const requestId = useRef<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const payNow = async () => {
    setBusy(true);
    setNotice(null);
    requestId.current ??= newRequestId();
    try {
      const orderId = await client.createOrder(
        requestId.current,
        quote,
        address.address,
      );
      const outcome = await client.pay(orderId);
      if (outcome === "paid") {
        onPaid(orderId);
        return;
      }
      setFailed(true);
      setNotice(PAYMENT_FAILED);
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h2 className="text-lg font-bold tracking-tight">Payment</h2>
      <p className="mt-2 text-sm text-neutral-500">
        Pay securely with UPI, cards, net banking or wallets.
      </p>
      {notice && (
        <p
          role="alert"
          className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {notice}
        </p>
      )}
      <Button
        size="lg"
        className="mt-5 w-full"
        onClick={payNow}
        loading={busy}
        status={!busy && failed ? "error" : undefined}
      >
        {busy
          ? "Processing…"
          : failed
            ? "Retry payment"
            : `Pay ${formatINR(quote.total)}`}
      </Button>
    </section>
  );
}
