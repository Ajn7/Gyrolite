import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CheckoutFlow, type CheckoutClient } from "./CheckoutFlow";
import { createGuestBag, type BagStorage } from "../lib/guestBag";

function memoryStorage(): BagStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

function fakeClient(overrides: Partial<CheckoutClient> = {}): CheckoutClient {
  return {
    signedIn: vi.fn(async () => false),
    sendOtp: vi.fn(async () => ({})),
    verifyOtp: vi.fn(async () => ({ isNew: false })),
    saveProfile: vi.fn(async () => {}),
    addToAccountBag: vi.fn(async () => {}),
    accountBag: vi.fn(async () => [
      { key: "l1", revisionId: "r1", name: "Tee", size: "L", color: "#1c1c1e", qty: 1 },
    ]),
    addresses: vi.fn(async () => []),
    saveAddress: vi.fn(),
    removeAddress: vi.fn(async () => {}),
    quote: vi.fn(async () => ({
      quoteId: "q1", subtotal: 50000, discount: 0, tax: 5000, shipping: 5000, total: 60000, coupon: null,
    })),
    createOrder: vi.fn(async () => "order-1"),
    pay: vi.fn(async () => "paid" as const),
    order: vi.fn(async () => null),
    ...overrides,
  };
}

function renderFlow(client = fakeClient()) {
  const bag = createGuestBag(memoryStorage());
  render(<CheckoutFlow client={client} bag={bag} newRequestId={() => "req-1"} />);
  return { client, bag };
}

describe("CheckoutFlow", () => {
  it("should_ask_for_the_mobile_number_when_the_shopper_is_signed_out", async () => {
    renderFlow();

    expect(await screen.findByLabelText("Mobile number")).toBeTruthy();
  });

  it("should_move_the_guest_bag_into_the_account_and_ask_for_an_address_when_login_completes", async () => {
    const client = fakeClient();
    const bag = createGuestBag(memoryStorage());
    bag.add({ designId: "d1", name: "Tee", size: "L", color: "#1c1c1e" });
    render(<CheckoutFlow client={client} bag={bag} newRequestId={() => "req-1"} />);
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Mobile number"), "9876543210");
    await user.click(screen.getByRole("button", { name: "Get OTP" }));
    await user.type(await screen.findByLabelText("Enter OTP"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    expect(await screen.findByRole("heading", { name: "Delivery address" })).toBeTruthy();
    expect(client.addToAccountBag).toHaveBeenCalledWith("d1", "L", 1);
    expect(bag.lines()).toEqual([]);
  });

  it("should_show_the_empty_bag_when_the_signed_in_account_has_nothing_to_buy", async () => {
    const client = fakeClient({ signedIn: vi.fn(async () => true), accountBag: vi.fn(async () => []) });

    renderFlow(client);

    expect(await screen.findByRole("heading", { name: "Your bag is empty" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Delivery address" })).toBeNull();
  });

  it("should_confirm_the_order_when_the_shopper_continues_and_pays", async () => {
    const home = { id: "a1", label: "Home", address: "Asha K\nMG Road", is_default: true };
    const client = fakeClient({
      signedIn: vi.fn(async () => true),
      addresses: vi.fn(async () => [home]),
      order: vi.fn(async () => ({
        id: "order-1", reference: "GY-ORDER1", status: "Confirmed" as const, total: 60000, itemCount: 1,
        createdAt: "2026-12-30T10:00:00Z", address: home.address, history: [], courier: null, tracking: null, trackingUrl: null,
      })),
    });
    renderFlow(client);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Continue to payment" }));
    await user.click(await screen.findByRole("button", { name: "Pay ₹600" }));

    expect(await screen.findByRole("heading", { name: "Order placed" })).toBeTruthy();
    expect(client.createOrder).toHaveBeenCalledWith("req-1", expect.objectContaining({ quoteId: "q1" }), home.address);
  });

  it("should_explain_which_guest_item_could_not_be_moved_into_the_account", async () => {
    const client = fakeClient({
      signedIn: vi.fn(async () => true),
      addToAccountBag: vi.fn(async () => {
        throw new Error("This design is no longer saved in this browser.");
      }),
    });
    const bag = createGuestBag(memoryStorage());
    bag.add({ designId: "d1", name: "Night tee", size: "M", color: "#1c1c1e" });

    render(<CheckoutFlow client={client} bag={bag} newRequestId={() => "req-1"} />);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Night tee (M) wasn't added: This design is no longer saved in this browser.",
    );
  });

  it("should_show_the_service_error_when_the_store_cannot_be_reached", async () => {
    const client = fakeClient({
      signedIn: vi.fn(async () => {
        throw new Error("Service unavailable. Retry when the local backend is running.");
      }),
    });

    renderFlow(client);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Service unavailable. Retry when the local backend is running.",
    );
  });

  it("should_use_a_new_request_id_when_the_quote_changes_after_a_failed_payment", async () => {
    const home = { id: "a1", label: "Home", address: "Asha K\nMG Road", is_default: true };
    const client = fakeClient({
      signedIn: vi.fn(async () => true),
      addresses: vi.fn(async () => [home]),
      pay: vi.fn(async () => "failed" as const),
      quote: vi.fn(async (code: string) => ({
        quoteId: code ? "q2" : "q1", subtotal: 50000, discount: code ? 5000 : 0, tax: 5000, shipping: 5000,
        total: code ? 55000 : 60000, coupon: code || null,
      })),
    });
    let n = 0;
    render(<CheckoutFlow client={client} bag={createGuestBag(memoryStorage())} newRequestId={() => `req-${++n}`} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Continue to payment" }));
    await user.click(await screen.findByRole("button", { name: "Pay ₹600" }));
    await screen.findByRole("button", { name: "Retry payment" });

    await user.type(screen.getByLabelText("Coupon code"), "SAVE");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await user.click(await screen.findByRole("button", { name: "Pay ₹550" }));

    expect(client.createOrder).toHaveBeenLastCalledWith("req-2", expect.objectContaining({ quoteId: "q2" }), home.address);
  });

  it("should_cache_the_account_count_then_zero_it_when_the_order_is_placed", async () => {
    const home = { id: "a1", label: "Home", address: "Asha K\nMG Road", is_default: true };
    const client = fakeClient({
      signedIn: vi.fn(async () => true),
      addresses: vi.fn(async () => [home]),
      order: vi.fn(async () => ({
        id: "order-1", reference: "GY-ORDER1", status: "Confirmed" as const, total: 60000, itemCount: 1,
        createdAt: "t", address: home.address, history: [], courier: null, tracking: null, trackingUrl: null,
      })),
    });
    const bag = createGuestBag(memoryStorage());
    render(<CheckoutFlow client={client} bag={bag} newRequestId={() => "req-1"} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Continue to payment" }));
    const countBeforePaying = bag.accountCount();

    await user.click(await screen.findByRole("button", { name: "Pay ₹600" }));
    await screen.findByRole("heading", { name: "Order placed" });

    expect(countBeforePaying).toBe(1);
    expect(bag.accountCount()).toBe(0);
  });

  it("should_show_the_delivery_address_on_payment_and_go_back_when_change_is_clicked", async () => {
    const home = { id: "a1", label: "Home", address: "Asha K\nMG Road", is_default: true };
    const client = fakeClient({ signedIn: vi.fn(async () => true), addresses: vi.fn(async () => [home]) });
    renderFlow(client);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Continue to payment" }));

    const summary = await screen.findByRole("region", { name: "Delivering to" });
    const shown = summary.textContent;
    await user.click(screen.getByRole("button", { name: "Change address" }));

    expect(shown).toContain("Asha K");
    expect(await screen.findByRole("heading", { name: "Delivery address" })).toBeTruthy();
  });

  it("should_still_confirm_the_order_when_it_cannot_be_reloaded_after_payment", async () => {
    const home = { id: "a1", label: "Home", address: "Asha K\nMG Road", is_default: true };
    const client = fakeClient({
      signedIn: vi.fn(async () => true),
      addresses: vi.fn(async () => [home]),
      createOrder: vi.fn(async () => "3f2a9c1e-0000-4000-8000-000000000001"),
      order: vi.fn(async () => {
        throw new Error("Service unavailable");
      }),
    });
    renderFlow(client);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Continue to payment" }));

    await user.click(await screen.findByRole("button", { name: "Pay ₹600" }));

    expect(await screen.findByRole("heading", { name: "Order placed" })).toBeTruthy();
    expect(screen.getByText("Order GY-3F2A9C1E")).toBeTruthy();
  });
});
