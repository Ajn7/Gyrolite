import { describe, expect, it } from "vitest";
import { allowedStep } from "./checkoutGate";

describe("allowedStep", () => {
  it("should_send_to_login_when_signed_out_shopper_wants_address", () => {
    const state = { signedIn: false, bagCount: 1, addressId: null };

    const step = allowedStep("address", state);

    expect(step).toBe("login");
  });

  it("should_send_to_address_when_payment_is_wanted_without_an_address", () => {
    const state = { signedIn: true, bagCount: 1, addressId: null };

    const step = allowedStep("payment", state);

    expect(step).toBe("address");
  });

  it("should_allow_payment_when_signed_in_with_items_and_an_address", () => {
    const state = { signedIn: true, bagCount: 2, addressId: "a1" };

    const step = allowedStep("payment", state);

    expect(step).toBe("payment");
  });

  it("should_send_to_bag_when_bag_is_empty_even_if_signed_in", () => {
    const state = { signedIn: true, bagCount: 0, addressId: "a1" };

    const step = allowedStep("payment", state);

    expect(step).toBe("bag");
  });
});
