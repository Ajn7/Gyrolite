import { describe, expect, it } from "vitest";
import { formatINR } from "./money";

describe("formatINR", () => {
  it("should_show_whole_rupees_without_decimals_when_paise_is_zero", () => {
    const amount = 50000;

    const text = formatINR(amount);

    expect(text).toBe("₹500");
  });

  it("should_show_two_decimals_when_amount_has_paise", () => {
    const amount = 1250;

    const text = formatINR(amount);

    expect(text).toBe("₹12.50");
  });

  it("should_group_digits_in_lakhs_when_amount_is_one_lakh", () => {
    const amount = 10000000;

    const text = formatINR(amount);

    expect(text).toBe("₹1,00,000");
  });
});
