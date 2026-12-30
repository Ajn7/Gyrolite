import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "./LoginForm";
import type { CommerceClient } from "../client";

function fakeClient() {
  return {
    sendOtp: vi.fn<CommerceClient["sendOtp"]>(async () => ({})),
    verifyOtp: vi.fn<CommerceClient["verifyOtp"]>(async () => ({
      isNew: false,
    })),
    saveProfile: vi.fn<CommerceClient["saveProfile"]>(async () => {}),
  };
}

/** Render the form and get to the OTP screen for 98765 43210. */
async function atOtpScreen(client = fakeClient(), onDone = () => {}) {
  const user = userEvent.setup({
    advanceTimers: (ms) => {
      if (vi.isFakeTimers()) vi.advanceTimersByTime(ms);
    },
  });
  render(<LoginForm client={client} onDone={onDone} />);
  await user.type(screen.getByLabelText("Mobile number"), "9876543210");
  await user.click(screen.getByRole("button", { name: "Get OTP" }));
  await screen.findByText(/Sent to/);
  return { client, user };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("LoginForm", () => {
  it("should_show_an_error_and_not_send_an_otp_when_mobile_is_invalid", async () => {
    const client = fakeClient();
    render(<LoginForm client={client} onDone={() => {}} />);

    await userEvent.type(screen.getByLabelText("Mobile number"), "12345");
    await userEvent.click(screen.getByRole("button", { name: "Get OTP" }));

    expect({
      error: screen.getByRole("alert").textContent,
      sent: client.sendOtp.mock.calls.length,
    }).toEqual({ error: "Enter a valid 10-digit mobile number", sent: 0 });
  });

  it("should_send_otp_and_show_the_code_screen_when_mobile_is_valid", async () => {
    const client = fakeClient();
    render(<LoginForm client={client} onDone={() => {}} />);

    await userEvent.type(screen.getByLabelText("Mobile number"), "98765 43210");
    await userEvent.click(screen.getByRole("button", { name: "Get OTP" }));

    expect({
      sentTo: client.sendOtp.mock.calls[0]?.[0],
      notice: (await screen.findByText(/Sent to/)).textContent,
    }).toEqual({ sentTo: "+919876543210", notice: "Sent to +91 98765 43210" });
  });

  it("should_unlock_resend_after_30_seconds_and_send_a_new_otp", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { client, user } = await atOtpScreen();
    const locked = screen.getByRole("button", { name: /Resend OTP in 30s/ });

    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    await user.click(screen.getByRole("button", { name: "Resend OTP" }));

    expect({
      wasLocked: (locked as HTMLButtonElement).disabled,
      sends: client.sendOtp.mock.calls.length,
    }).toEqual({ wasLocked: true, sends: 2 });
  });

  it("should_say_incorrect_code_and_stay_when_the_otp_is_wrong", async () => {
    const client = fakeClient();
    client.verifyOtp.mockRejectedValueOnce(
      new Error("Token has expired or is invalid"),
    );
    const onDone = vi.fn();
    const { user } = await atOtpScreen(client, onDone);

    await user.type(screen.getByLabelText("Enter OTP"), "111111");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    expect({
      error: (await screen.findByRole("alert")).textContent,
      done: onDone.mock.calls.length,
    }).toEqual({ error: "Incorrect or expired code. Try again.", done: 0 });
  });

  it("should_finish_login_when_an_existing_customer_enters_the_right_code", async () => {
    const onDone = vi.fn();
    const { client, user } = await atOtpScreen(fakeClient(), onDone);

    await user.type(screen.getByLabelText("Enter OTP"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    expect({
      verified: client.verifyOtp.mock.calls[0],
      done: onDone.mock.calls.length,
    }).toEqual({ verified: ["+919876543210", "123456"], done: 1 });
  });

  it("should_ask_for_a_name_and_save_it_when_the_customer_is_new", async () => {
    const client = fakeClient();
    client.verifyOtp.mockResolvedValueOnce({ isNew: true });
    const onDone = vi.fn();
    const { user } = await atOtpScreen(client, onDone);
    await user.type(screen.getByLabelText("Enter OTP"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    await user.type(await screen.findByLabelText("Your name"), "Asha K");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect({
      saved: client.saveProfile.mock.calls[0],
      done: onDone.mock.calls.length,
    }).toEqual({ saved: ["Asha K"], done: 1 });
  });

  it("should_show_the_demo_code_when_the_server_is_in_demo_mode", async () => {
    const client = fakeClient();
    client.sendOtp.mockResolvedValue({ demoCode: "123456" });

    await atOtpScreen(client);

    expect(screen.getByRole("status").textContent).toBe("Demo mode: use OTP 123456");
  });

  it("should_explain_when_the_otp_cannot_be_sent", async () => {
    const client = fakeClient();
    client.sendOtp.mockRejectedValue(new Error("Phone signups are disabled"));
    render(<LoginForm client={client} onDone={() => {}} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Mobile number"), "7736708030");
    await user.click(screen.getByRole("button", { name: "Get OTP" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Couldn't send the code. Phone signups are disabled",
    );
  });

  it("should_show_the_server_reason_when_verification_fails_for_a_setup_problem", async () => {
    const client = fakeClient();
    client.verifyOtp.mockRejectedValue(
      new Error("Demo OTP needs SUPABASE_SERVICE_ROLE_KEY in tshirt-designer/.env.local."),
    );
    const { user } = await atOtpScreen(client);

    await user.type(screen.getByLabelText("Enter OTP"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Demo OTP needs SUPABASE_SERVICE_ROLE_KEY in tshirt-designer/.env.local.",
    );
  });

  it("should_introduce_the_login_with_a_heading", () => {
    render(<LoginForm client={fakeClient()} onDone={() => {}} />);

    expect(screen.getByRole("heading", { name: "Log in or sign up" })).toBeTruthy();
  });
});
