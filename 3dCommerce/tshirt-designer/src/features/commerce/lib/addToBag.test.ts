import { describe, expect, it, vi } from "vitest";
import { addDesignToBag, type AddToBagDeps } from "./addToBag";
import { createGuestBag, type BagStorage } from "./guestBag";

function memoryStorage(): BagStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

function deps(overrides: Partial<AddToBagDeps> = {}): AddToBagDeps {
  return {
    setSize: vi.fn(),
    project: vi.fn(() => ({ id: "d1", name: "Night tee", shirtColor: "#1c1c1e", revision: undefined })),
    save: vi.fn(async () => true),
    addToServerCart: vi.fn(async () => {}),
    bag: createGuestBag(memoryStorage()),
    navigate: vi.fn(),
    ...overrides,
  };
}

describe("addDesignToBag", () => {
  it("should_save_then_add_the_chosen_size_to_the_guest_bag_and_open_the_bag", async () => {
    const d = deps();

    await addDesignToBag("XL", d);

    expect(d.setSize).toHaveBeenCalledWith("XL");
    expect(d.bag.lines()).toEqual([{ designId: "d1", name: "Night tee", size: "XL", color: "#1c1c1e", qty: 1 }]);
    expect(d.navigate).toHaveBeenCalledWith("/bag");
  });

  it("should_leave_the_bag_alone_when_saving_fails", async () => {
    const d = deps({ save: vi.fn(async () => false) });

    await addDesignToBag("M", d);

    expect(d.bag.lines()).toEqual([]);
    expect(d.navigate).not.toHaveBeenCalled();
  });

  it("should_use_the_account_cart_when_the_design_is_an_account_revision", async () => {
    const d = deps({ project: vi.fn(() => ({ id: "d1", name: "Tee", shirtColor: "#000", revision: { id: "r1" } })) });

    await addDesignToBag("M", d);

    expect(d.addToServerCart).toHaveBeenCalled();
    expect(d.save).not.toHaveBeenCalled();
    expect(d.bag.lines()).toEqual([]);
  });
});
