import { describe, expect, it } from "vitest";
import { isValidOtp } from "./otp";

describe("isValidOtp", () => {
  it("should_accept_code_when_it_is_six_digits", () => {
    const code = "123456";

    const valid = isValidOtp(code);

    expect(valid).toBe(true);
  });

  it("should_reject_code_when_it_contains_a_letter", () => {
    const code = "12a456";

    const valid = isValidOtp(code);

    expect(valid).toBe(false);
  });
});
