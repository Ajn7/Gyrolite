import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { BagLink } from "./BagLink";
import { createGuestBag, type BagStorage } from "../lib/guestBag";

function memoryStorage(): BagStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

describe("BagLink", () => {
  it("should_show_the_item_count_and_follow_bag_changes", () => {
    const bag = createGuestBag(memoryStorage());
    bag.add({ designId: "d1", name: "Tee", size: "M", color: "#000" });
    render(<BagLink bag={bag} changeEvent="bag-test" />);

    act(() => {
      bag.setQty("d1", "M", 3);
      window.dispatchEvent(new Event("bag-test"));
    });

    expect(screen.getByRole("link", { name: "Bag, 3 items" }).getAttribute("href")).toBe("/bag");
  });

  it("should_add_the_account_bag_count_to_guest_items", () => {
    const bag = createGuestBag(memoryStorage());
    bag.add({ designId: "d1", name: "Tee", size: "M", color: "#000" });
    bag.setAccountCount(2);

    render(<BagLink bag={bag} changeEvent="bag-test" />);

    expect(screen.getByRole("link", { name: "Bag, 3 items" })).toBeTruthy();
  });
});
