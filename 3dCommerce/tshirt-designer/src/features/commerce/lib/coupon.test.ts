import { describe, expect, it } from "vitest";
import { couponMessage } from "./coupon";

describe("couponMessage", () => {
  it("should_explain_full_usage_when_backend_says_coupon_exhausted", () => {
    const error = "Coupon exhausted";

    const message = couponMessage(error);

    expect(message).toBe("This coupon has been fully used.");
  });

  it("should_use_a_generic_message_when_backend_error_is_unknown", () => {
    const error = "relation does not exist";

    const message = couponMessage(error);

    expect(message).toBe("Couldn't apply this coupon. Please try again.");
  });

  it("should_say_not_valid_when_backend_says_coupon_unavailable", () => {
    const error = "Coupon unavailable";

    const message = couponMessage(error);

    expect(message).toBe("This coupon isn't valid for your bag.");
  });

  it("should_say_already_used_when_backend_says_customer_limit_reached", () => {
    const error = "Customer coupon limit reached";

    const message = couponMessage(error);

    expect(message).toBe("You've already used this coupon.");
  });
});
