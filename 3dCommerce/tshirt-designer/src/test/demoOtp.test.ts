import { describe, expect, it, vi } from "vitest";
import { demoOtpCode, demoSignIn, type DemoDeps } from "@gyrolite/contracts/demoOtp";

function deps(overrides: Partial<DemoDeps> = {}): DemoDeps {
  return {
    code: "123456",
    secret: "service-secret",
    signIn: vi.fn(async () => ({ error: null })),
    createUser: vi.fn(async () => ({ error: null })),
    ...overrides,
  };
}

describe("demoOtpCode", () => {
  it("should_be_off_when_no_demo_code_is_configured", () => {
    const code = demoOtpCode({ NODE_ENV: "development" });

    expect(code).toBeNull();
  });

  it("should_stay_off_in_production_even_when_a_code_is_configured", () => {
    const code = demoOtpCode({ NODE_ENV: "production", GYROLITE_DEMO_OTP: "123456" });

    expect(code).toBeNull();
  });

  it("should_return_the_configured_code_in_development", () => {
    const code = demoOtpCode({ NODE_ENV: "development", GYROLITE_DEMO_OTP: "123456" });

    expect(code).toBe("123456");
  });
});

describe("demoSignIn", () => {
  it("should_reject_a_wrong_code_without_touching_auth", async () => {
    const d = deps();

    const signingIn = demoSignIn("+917736708030", "000000", d);

    await expect(signingIn).rejects.toThrow("Incorrect or expired code");
    expect(d.signIn).not.toHaveBeenCalled();
  });

  it("should_sign_in_with_the_phone_identity_when_the_code_matches", async () => {
    const d = deps();

    await demoSignIn("+917736708030", "123456", d);

    expect(d.signIn).toHaveBeenCalledWith({
      email: "917736708030@phone.gyrolite.local",
      password: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
  });

  it("should_create_the_confirmed_phone_user_then_sign_in_when_it_is_the_first_login", async () => {
    const signIn = vi
      .fn<DemoDeps["signIn"]>()
      .mockResolvedValueOnce({ error: { message: "Invalid login credentials" } })
      .mockResolvedValue({ error: null });
    const d = deps({ signIn });

    await demoSignIn("+917736708030", "123456", d);

    expect(d.createUser).toHaveBeenCalledWith({
      email: "917736708030@phone.gyrolite.local",
      phone: "917736708030",
      password: expect.stringMatching(/^[0-9a-f]{64}$/),
      email_confirm: true,
      phone_confirm: true,
    });
    expect(signIn).toHaveBeenCalledTimes(2);
  });

  it("should_explain_when_the_number_already_has_a_real_otp_account", async () => {
    const d = deps({
      signIn: vi.fn(async () => ({ error: { message: "Invalid login credentials" } })),
      createUser: vi.fn(async () => ({ error: { message: "Phone number already registered by another user" } })),
    });

    const signingIn = demoSignIn("+917736708030", "123456", d);

    await expect(signingIn).rejects.toThrow("Phone number already registered by another user");
  });

  it("should_derive_a_different_password_for_a_different_secret", async () => {
    const first = deps();
    const second = deps({ secret: "another-secret" });

    await demoSignIn("+917736708030", "123456", first);
    await demoSignIn("+917736708030", "123456", second);

    const password = (d: DemoDeps) => vi.mocked(d.signIn).mock.calls[0][0].password;
    expect(password(first)).not.toBe(password(second));
  });
});
