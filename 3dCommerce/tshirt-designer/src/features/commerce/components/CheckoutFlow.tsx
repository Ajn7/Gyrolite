"use client";

import { useEffect, useState } from "react";
import { LoginForm } from "./LoginForm";
import { AddressStep } from "./AddressStep";
import { BagView } from "./BagView";
import { PriceSummary } from "./PriceSummary";
import { PaymentStep } from "./PaymentStep";
import { OrderConfirmed } from "./OrderConfirmed";
import { Button } from "@/components/ui/Button";
import { allowedStep } from "../lib/checkoutGate";
import type { createGuestBag } from "../lib/guestBag";
import { orderReference, type AccountBagLine } from "../httpClient";
import type {
  AddressClient,
  CommerceClient,
  OrdersClient,
  PaymentClient,
  QuoteClient,
  OrderSummary,
  Quote,
  SavedAddress,
} from "../client";
import { mergeGuestBag, type BagSyncClient } from "../lib/mergeGuestBag";

export type CheckoutClient = CommerceClient &
  BagSyncClient &
  AddressClient &
  QuoteClient &
  PaymentClient &
  Pick<OrdersClient, "order"> & {
    signedIn(): Promise<boolean>;
    accountBag(): Promise<AccountBagLine[]>;
  };

export interface CheckoutFlowProps {
  client: CheckoutClient;
  bag: ReturnType<typeof createGuestBag>;
  newRequestId: () => string;
}

const noop = () => {};

export function CheckoutFlow({ client, bag, newRequestId }: CheckoutFlowProps) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [lines, setLines] = useState<AccountBagLine[] | null>(null);
  const [address, setAddress] = useState<SavedAddress | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [wanted, setWanted] = useState<"address" | "payment">("address");
  const [failure, setFailure] = useState<string | null>(null);
  const [mergeErrors, setMergeErrors] = useState<string[]>([]);
  const [placed, setPlaced] = useState<OrderSummary | null>(null);

  const onPaid = async (orderId: string) => {
    // Payment confirmation empties the server bag.
    bag.setAccountCount(0);
    const order = await client.order(orderId).catch(() => null);
    // Payment went through even if the order can't be reloaded right now.
    setPlaced(
      order ?? {
        id: orderId,
        reference: orderReference(orderId),
        status: "Confirmed",
        total: quote!.total,
        itemCount: lines!.reduce((n, l) => n + l.qty, 0),
        createdAt: new Date().toISOString(),
      },
    );
  };

  useEffect(() => {
    const fail = (e: Error) => setFailure(e.message);
    client.signedIn().then(setSignedIn, fail);
  }, [client]);

  useEffect(() => {
    if (!signedIn) return;
    // Lines the shopper added before logging in join the account bag first.
    mergeGuestBag(bag, client)
      .then(({ failed }) => {
        setMergeErrors(
          failed.map((f) => `${f.line.name} (${f.line.size}) wasn't added: ${f.message}`),
        );
        return client.accountBag();
      })
      .then((account) => {
        bag.setAccountCount(account.reduce((n, l) => n + l.qty, 0));
        setLines(account);
      }, (e: Error) => setFailure(e.message));
  }, [signedIn, bag, client]);

  if (failure)
    return (
      <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
        {failure}
      </p>
    );
  if (placed) return <OrderConfirmed order={placed} />;
  if (signedIn === false)
    return <LoginForm client={client} onDone={() => setSignedIn(true)} />;
  if (!lines) return null;
  const step = allowedStep(wanted, {
    signedIn: true,
    bagCount: lines.length,
    addressId: address?.id ?? null,
  });
  const notices = mergeErrors.length > 0 && (
    <div role="alert" className="mb-6 border border-red-300 bg-red-50 p-3 text-sm text-red-800">
      {mergeErrors.map((m) => (
        <p key={m}>{m}</p>
      ))}
    </div>
  );
  if (step === "bag")
    return (
      <>
        {notices}
        <BagView lines={[]} price={null} onQty={noop} onRemove={noop} onCheckout={noop} />
      </>
    );
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      {notices && <div className="lg:col-span-2">{notices}</div>}
      <div>
        {step === "payment" && address && quote ? (
          <>
            <section
              aria-labelledby="delivering-to"
              className="mb-8 flex items-start justify-between gap-4 border border-neutral-200 p-4"
            >
              <div className="min-w-0">
                <h2 id="delivering-to" className="meta text-neutral-500">
                  Delivering to
                </h2>
                <p className="mt-1 whitespace-pre-line text-sm">{address.address}</p>
              </div>
              <button
                type="button"
                onClick={() => setWanted("address")}
                aria-label="Change address"
                className="text-sm font-semibold underline underline-offset-4"
              >
                Change
              </button>
            </section>
            {/* A new quote (e.g. coupon changed) is a new checkout: fresh request id. */}
            <PaymentStep
              key={quote.quoteId}
              client={client}
              quote={quote}
              address={address}
              newRequestId={newRequestId}
              onPaid={onPaid}
            />
          </>
        ) : (
          <>
            <AddressStep client={client} onSelect={setAddress} />
            <Button
              className="mt-6"
              disabled={!address || !quote}
              onClick={() => setWanted("payment")}
            >
              Continue to payment
            </Button>
          </>
        )}
      </div>
      <aside>
        <PriceSummary client={client} onQuote={setQuote} />
      </aside>
    </div>
  );
}
