"use client";

import { BagLink } from "./components/BagLink";
import { BAG_CHANGED } from "./browser";
import { useGuestBag } from "./useGuestBag";

/** Bag icon + count for any site header. */
export function HeaderBag() {
  const bag = useGuestBag();
  return bag ? <BagLink bag={bag} changeEvent={BAG_CHANGED} /> : <span className="h-9 w-9" />;
}
