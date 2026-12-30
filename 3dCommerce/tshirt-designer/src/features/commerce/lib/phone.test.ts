import { describe, expect, it } from "vitest";
import { normalizeMobile } from "./phone";

describe("normalizeMobile", () => {
  it("should_return_e164_when_ten_digits_are_typed_with_spaces", () => {
    const typed = "98765 43210";

    const mobile = normalizeMobile(typed);

    expect(mobile).toBe("+919876543210");
  });

  it("should_return_e164_when_number_already_has_plus_91", () => {
    const typed = "+91 98765 43210";

    const mobile = normalizeMobile(typed);

    expect(mobile).toBe("+919876543210");
  });

  it("should_return_null_when_number_starts_with_5", () => {
    const typed = "5876543210";

    const mobile = normalizeMobile(typed);

    expect(mobile).toBeNull();
  });

  it("should_return_null_when_only_nine_digits_are_typed", () => {
    const typed = "987654321";

    const mobile = normalizeMobile(typed);

    expect(mobile).toBeNull();
  });
});
