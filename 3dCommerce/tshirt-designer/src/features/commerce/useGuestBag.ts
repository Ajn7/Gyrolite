"use client";

import { useEffect, useState } from "react";
import { guestBag } from "./browser";

/** The guest bag, available after mount (localStorage is browser-only). */
export function useGuestBag() {
  const [bag, setBag] = useState<ReturnType<typeof guestBag> | null>(null);
  useEffect(() => setBag(guestBag()), []);
  return bag;
}
