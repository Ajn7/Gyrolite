import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PaymentStep, type PaymentStepProps } from "./PaymentStep";
import type { PaymentClient, Quote, SavedAddress } from "../client";

const QUOTE: Quote = {
  quoteId: "q1",
  subtotal: 50000,
  discount: 0,
  tax: 5000,
  shipping: 5000,
  total: 60000,
  coupon: null,
};
const HOME: SavedAddress = {
  id: "a1",
  label: "Home",
  address: "Asha K\nFlat 4B\nMG Road\nKochi, Kerala 682016\nMobile: +919876543210",
  is_default: true,
};

function fakeClient() {
  return {
    createOrder: vi.fn<PaymentClient["createOrder"]>(async () => "order-1"),
    pay: vi.fn<PaymentClient["pay"]>(async () => "paid"),
  };
}

function renderPayment(overrides: Partial<PaymentStepProps> = {}) {
  const props: PaymentStepProps = {
    client: fakeClient(),
    quote: QUOTE,
    address: HOME,
    newRequestId: vi.fn(() => "req-1"),
    onPaid: vi.fn(),
    ...overrides,
  };
  render(<PaymentStep {...props} />);
  return props;
}

describe("PaymentStep", () => {
  it("should_show_the_exact_amount_on_the_pay_button", () => {
    renderPayment();

    const pay = screen.getByRole("button", { name: /^Pay/ });

    expect(pay.textContent).toBe("Pay ₹600");
  });

  it("should_create_the_order_open_the_gateway_and_finish_when_payment_succeeds", async () => {
    const client = fakeClient();
    const props = renderPayment({ client });

    await userEvent.click(screen.getByRole("button", { name: "Pay ₹600" }));

    expect({
      order: client.createOrder.mock.calls[0],
      paid: client.pay.mock.calls[0],
      done: vi.mocked(props.onPaid).mock.calls[0],
    }).toEqual({
      order: ["req-1", QUOTE, HOME.address],
      paid: ["order-1"],
      done: ["order-1"],
    });
  });

  it("should_offer_retry_and_reuse_the_same_request_when_payment_fails", async () => {
    const client = fakeClient();
    client.pay.mockResolvedValueOnce("failed");
    const props = renderPayment({ client });
    await userEvent.click(screen.getByRole("button", { name: "Pay ₹600" }));
    const notice = (await screen.findByRole("alert")).textContent;

    await userEvent.click(screen.getByRole("button", { name: "Retry payment" }));

    expect({
      notice,
      requestIds: vi.mocked(props.newRequestId).mock.calls.length,
      orderKeys: client.createOrder.mock.calls.map((call) => call[0]),
      done: vi.mocked(props.onPaid).mock.calls[0],
    }).toEqual({
      notice: "Payment didn't go through. If money was deducted, it will be refunded automatically.",
      requestIds: 1,
      orderKeys: ["req-1", "req-1"],
      done: ["order-1"],
    });
  });

  it("should_disable_the_pay_button_while_payment_is_in_progress", async () => {
    const client = fakeClient();
    client.pay.mockReturnValueOnce(new Promise(() => {}));
    renderPayment({ client });

    await userEvent.click(screen.getByRole("button", { name: "Pay ₹600" }));

    const busy = await screen.findByRole("button", { name: "Processing…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
  });

  it("should_show_the_reason_and_reenable_pay_when_the_order_cannot_be_created", async () => {
    const client = fakeClient();
    client.createOrder.mockRejectedValueOnce(new Error("Quote expired. Review the total again"));
    renderPayment({ client });

    await userEvent.click(screen.getByRole("button", { name: "Pay ₹600" }));

    expect({
      notice: (await screen.findByRole("alert")).textContent,
      enabled: !(screen.getByRole("button", { name: /Pay|Retry/ }) as HTMLButtonElement).disabled,
    }).toEqual({ notice: "Quote expired. Review the total again", enabled: true });
  });
});
