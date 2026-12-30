"use client";

// Browser wiring for the shopper flow: the real transport, Razorpay checkout
// and the localStorage guest bag. Logic lives in httpClient.ts / lib/*, which
// are unit-tested; this file only connects them to the browser.

import { designRepository } from "@/features/configurator/services/LocalDesignRepository";
import { prepareOrder } from "@/features/configurator/services/prepareOrder";
import { createHttpClient, type Transport } from "./httpClient";
import { createGuestBag, type BagStorage } from "./lib/guestBag";
import type { PaymentOutcome } from "./client";

/** Fired on window whenever the guest bag changes (header badge listens). */
export const BAG_CHANGED = "gyrolite:bag-changed";

async function parse(res: Response) {
  const value = await res.json();
  if (!res.ok) throw new Error(value.error || "Request failed");
  return value;
}

const transport: Transport = {
  post: (action, fields) =>
    fetch("/api/commerce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...fields }),
    }).then(parse),
  get: (params = {}) =>
    fetch("/api/commerce?" + new URLSearchParams(params), {
      cache: "no-store",
    }).then(parse),
};

type RazorpayInstance = { open(): void; on(event: string, fn: () => void): void };
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

async function loadRazorpay(): Promise<RazorpayCtor> {
  const global = window as unknown as { Razorpay?: RazorpayCtor };
  if (!global.Razorpay)
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Payment checkout could not load. Check your connection."));
      document.head.appendChild(script);
    });
  return global.Razorpay!;
}

async function openCheckout(checkout: Record<string, unknown>): Promise<PaymentOutcome> {
  const Razorpay = await loadRazorpay();
  return new Promise((resolve) => {
    const rzp = new Razorpay({
      ...checkout,
      name: "Gyrolite",
      description: "Custom tees",
      theme: { color: "#000000" },
      // "paid" = submitted; the webhook confirms the order server-side.
      handler: () => resolve("paid"),
      modal: { ondismiss: () => resolve("dismissed") },
    });
    rzp.on("payment.failed", () => resolve("failed"));
    rzp.open();
  });
}

export const shop = createHttpClient({
  transport,
  openCheckout,
  loadDesign: (id) => designRepository.loadDesign(id),
  prepare: prepareOrder,
});

const storage: BagStorage = {
  getItem: (k) => window.localStorage.getItem(k),
  setItem: (k, v) => {
    window.localStorage.setItem(k, v);
    window.dispatchEvent(new Event(BAG_CHANGED));
  },
};

/** The browser's guest bag (call only in the browser). */
export const guestBag = () => createGuestBag(storage);
