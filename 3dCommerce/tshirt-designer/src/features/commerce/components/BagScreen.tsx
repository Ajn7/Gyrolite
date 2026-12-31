"use client";

import { useCallback, useEffect, useState } from "react";
import { BagView, type BagViewLine } from "./BagView";
import { PageLoading } from "@/components/ui/PageLoading";
import { designRepository } from "@/features/configurator/services/LocalDesignRepository";
import type { createGuestBag } from "../lib/guestBag";
import { mergeGuestBag, type BagSyncClient } from "../lib/mergeGuestBag";
import type { AccountBagLine } from "../httpClient";
import type { StorefrontPrice } from "../client";

export interface BagScreenClient extends BagSyncClient {
  signedIn(): Promise<boolean>;
  price(): Promise<StorefrontPrice>;
  accountBag(): Promise<AccountBagLine[]>;
  setAccountQty(line: Pick<AccountBagLine, "key" | "revisionId">, qty: number): Promise<void>;
}

export interface BagScreenProps {
  client: BagScreenClient;
  bag: ReturnType<typeof createGuestBag>;
  onCheckout: () => void;
}

const guestKey = (designId: string, size: string) => `${designId}|${size}`;

/**
 * The bag page. Signed out it edits the browser's guest bag; signed in it
 * first moves guest lines into the account and then edits the account bag.
 */
export function BagScreen({ client, bag, onCheckout }: BagScreenProps) {
  const [price, setPrice] = useState<StorefrontPrice | null>(null);
  const [account, setAccount] = useState<AccountBagLine[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [guest, setGuest] = useState<BagViewLine[] | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);

  const showGuest = useCallback(async () => {
    const raw = bag.lines();
    // Each guest line links back to its design and shows its saved preview when
    // the design still lives in this browser (best-effort — falls back to a swatch).
    const lines: BagViewLine[] = await Promise.all(
      raw.map(async (l) => ({
        key: guestKey(l.designId, l.size),
        name: l.name,
        size: l.size,
        color: l.color,
        qty: l.qty,
        href: `/configurator?id=${l.designId}`,
        preview: await designRepository
          .loadDesign(l.designId)
          .then((d) => d?.preview ?? null)
          .catch(() => null),
      })),
    );
    setGuest(lines);
  }, [bag]);
  const showAccount = useCallback(
    () =>
      client.accountBag().then((lines) => {
        bag.setAccountCount(lines.reduce((n, l) => n + l.qty, 0));
        setAccount(lines);
      }),
    [client, bag],
  );

  useEffect(() => {
    // Prices are optional here: the bag still works without them.
    client.price().then(setPrice, () => setPrice(null));
    // If the store can't be reached, keep the guest bag usable.
    client.signedIn().catch(() => false).then(async (signedIn) => {
      if (!signedIn) {
        bag.setAccountCount(0);
        return showGuest();
      }
      try {
        await mergeGuestBag(bag, client);
        await showAccount();
      } catch (error) {
        setProblem(`Couldn't load your bag. ${(error as Error).message}`);
      }
    });
  }, [client, bag, showGuest, showAccount]);

  const findGuest = (key: string) =>
    bag.lines().find((l) => guestKey(l.designId, l.size) === key)!;
  const findAccount = (key: string) => account!.find((l) => l.key === key)!;

  const onQty = async (key: string, qty: number) => {
    if (account) {
      setPendingKey(key);
      try {
        await client.setAccountQty(findAccount(key), qty);
        await showAccount();
      } finally {
        setPendingKey(null);
      }
      return;
    }
    const line = findGuest(key);
    bag.setQty(line.designId, line.size, qty);
    showGuest();
  };
  const onRemove = (key: string) => {
    if (account) return onQty(key, 0);
    const line = findGuest(key);
    bag.remove(line.designId, line.size);
    showGuest();
  };

  if (problem)
    return (
      <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
        {problem}
      </p>
    );
  const lines = account ?? guest;
  if (!lines) return <PageLoading label="Loading your bag…" />;
  return (
    <BagView
      lines={lines}
      price={price}
      onQty={onQty}
      onRemove={onRemove}
      onCheckout={() => {
        setCheckingOut(true);
        onCheckout();
      }}
      pendingKey={pendingKey}
      checkingOut={checkingOut}
    />
  );
}
