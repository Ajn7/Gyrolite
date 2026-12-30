import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BagScreen, type BagScreenClient } from "./BagScreen";
import { createGuestBag, type BagStorage } from "../lib/guestBag";

function memoryStorage(): BagStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

const PRICE = { unitPrice: 50000, currency: "INR", shipping: 5000, taxBps: 1000 };

function fakeClient(overrides: Partial<BagScreenClient> = {}): BagScreenClient {
  return {
    signedIn: vi.fn(async () => false),
    price: vi.fn(async () => PRICE),
    accountBag: vi.fn(async () => []),
    setAccountQty: vi.fn(async () => {}),
    addToAccountBag: vi.fn(async () => {}),
    ...overrides,
  };
}

function guestBagWithTee() {
  const bag = createGuestBag(memoryStorage());
  bag.add({ designId: "d1", name: "Night tee", size: "M", color: "#1c1c1e" });
  return bag;
}

describe("BagScreen", () => {
  it("should_update_the_guest_bag_when_a_signed_out_shopper_changes_quantity", async () => {
    const bag = guestBagWithTee();
    render(<BagScreen client={fakeClient()} bag={bag} onCheckout={vi.fn()} />);
    const user = userEvent.setup();

    await user.selectOptions(await screen.findByLabelText("Quantity for Night tee"), "3");

    expect(bag.lines()[0].qty).toBe(3);
    expect(screen.getByTestId("bag-subtotal").textContent).toBe("₹1,500");
  });

  it("should_drop_the_guest_line_when_a_signed_out_shopper_removes_it", async () => {
    const bag = guestBagWithTee();
    render(<BagScreen client={fakeClient()} bag={bag} onCheckout={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Remove Night tee" }));

    expect(bag.lines()).toEqual([]);
    expect(screen.getByRole("heading", { name: "Your bag is empty" })).toBeTruthy();
  });

  it("should_merge_then_manage_account_lines_when_the_shopper_is_signed_in", async () => {
    const account = { key: "l1", revisionId: "r1", name: "Night tee", size: "M", color: "#1c1c1e", qty: 2 };
    const accountBag = vi.fn().mockResolvedValueOnce([account]).mockResolvedValue([]);
    const client = fakeClient({ signedIn: vi.fn(async () => true), accountBag });
    const bag = guestBagWithTee();
    render(<BagScreen client={client} bag={bag} onCheckout={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Remove Night tee" }));

    expect(client.addToAccountBag).toHaveBeenCalledWith("d1", "M", 1);
    expect(client.setAccountQty).toHaveBeenCalledWith(account, 0);
    expect(await screen.findByRole("heading", { name: "Your bag is empty" })).toBeTruthy();
  });

  it("should_cache_the_account_item_count_for_the_header_when_signed_in", async () => {
    const account = { key: "l1", revisionId: "r1", name: "Night tee", size: "M", color: "#1c1c1e", qty: 3 };
    const client = fakeClient({ signedIn: vi.fn(async () => true), accountBag: vi.fn(async () => [account]) });
    const bag = createGuestBag(memoryStorage());

    render(<BagScreen client={client} bag={bag} onCheckout={vi.fn()} />);

    await screen.findByRole("button", { name: "Remove Night tee" });
    expect(bag.accountCount()).toBe(3);
  });

  it("should_clear_a_stale_account_count_when_signed_out", async () => {
    const bag = guestBagWithTee();
    bag.setAccountCount(5);

    render(<BagScreen client={fakeClient()} bag={bag} onCheckout={vi.fn()} />);

    await screen.findByRole("button", { name: "Remove Night tee" });
    expect(bag.accountCount()).toBe(0);
  });

  it("should_still_show_the_guest_bag_when_the_store_cannot_be_reached", async () => {
    const down = async () => {
      throw new Error("Service unavailable");
    };
    const client = fakeClient({ signedIn: vi.fn(down), price: vi.fn(down) });

    render(<BagScreen client={client} bag={guestBagWithTee()} onCheckout={vi.fn()} />);

    expect(await screen.findByRole("button", { name: "Remove Night tee" })).toBeTruthy();
  });

  it("should_explain_when_the_account_bag_cannot_be_loaded", async () => {
    const client = fakeClient({
      signedIn: vi.fn(async () => true),
      accountBag: vi.fn(async () => {
        throw new Error("Service unavailable");
      }),
    });

    render(<BagScreen client={client} bag={createGuestBag(memoryStorage())} onCheckout={vi.fn()} />);

    expect((await screen.findByRole("alert")).textContent).toBe("Couldn't load your bag. Service unavailable");
  });
});
