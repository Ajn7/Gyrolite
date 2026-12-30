import { describe, expect, it } from "vitest";
import { createGuestBag, type BagStorage } from "./guestBag";

/** In-memory stand-in for localStorage. */
function memoryStorage(initial: Record<string, string> = {}): BagStorage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

const TEE = { designId: "d1", name: "Sunset tee", size: "M", color: "#1c1c1e" };

describe("guest bag", () => {
  it("should_be_empty_when_nothing_is_stored", () => {
    const bag = createGuestBag(memoryStorage());

    const lines = bag.lines();

    expect(lines).toEqual([]);
  });

  it("should_hold_one_line_with_qty_1_when_a_design_is_added", () => {
    const storage = memoryStorage();
    createGuestBag(storage).add(TEE);

    const lines = createGuestBag(storage).lines();

    expect(lines).toEqual([{ ...TEE, qty: 1 }]);
  });

  it("should_increase_qty_when_same_design_and_size_is_added_again", () => {
    const bag = createGuestBag(memoryStorage());
    bag.add(TEE);

    bag.add(TEE);

    expect(bag.lines()).toEqual([{ ...TEE, qty: 2 }]);
  });

  it("should_cap_qty_at_10_when_a_larger_qty_is_set", () => {
    const bag = createGuestBag(memoryStorage());
    bag.add(TEE);

    bag.setQty("d1", "M", 25);

    expect(bag.lines()[0].qty).toBe(10);
  });

  it("should_keep_qty_at_1_when_zero_is_set", () => {
    const bag = createGuestBag(memoryStorage());
    bag.add(TEE);

    bag.setQty("d1", "M", 0);

    expect(bag.lines()[0].qty).toBe(1);
  });

  it("should_drop_only_that_line_when_a_line_is_removed", () => {
    const bag = createGuestBag(memoryStorage());
    bag.add(TEE);
    bag.add({ ...TEE, size: "L" });

    bag.remove("d1", "M");

    expect(bag.lines()).toEqual([{ ...TEE, size: "L", qty: 1 }]);
  });

  it("should_be_empty_when_stored_data_is_corrupt", () => {
    const bag = createGuestBag(
      memoryStorage({ "gyrolite:bag:v1": "{not json" }),
    );

    const lines = bag.lines();

    expect(lines).toEqual([]);
  });

  it("should_stay_at_10_when_the_same_design_is_added_to_a_full_line", () => {
    const bag = createGuestBag(memoryStorage());
    const tee = { designId: "d1", name: "Tee", size: "M", color: "#1c1c1e" };
    bag.add(tee);
    bag.setQty("d1", "M", 10);

    bag.add(tee);

    expect(bag.lines()[0].qty).toBe(10);
  });

  it("should_remember_the_account_bag_count_separately_from_guest_lines", () => {
    const storage = memoryStorage();
    createGuestBag(storage).setAccountCount(4);

    const bag = createGuestBag(storage);

    expect(bag.accountCount()).toBe(4);
    expect(bag.lines()).toEqual([]);
  });
});
