import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PriceSummary } from "./PriceSummary";
import type { Quote, QuoteClient } from "../client";

const BASE: Quote = {
  quoteId: "q1",
  subtotal: 50000,
  discount: 0,
  tax: 5000,
  shipping: 5000,
  total: 60000,
  coupon: null,
};
const WITH_STUDIO10: Quote = {
  ...BASE,
  quoteId: "q2",
  discount: 5000,
  tax: 4500,
  total: 54500,
  coupon: "STUDIO10",
};

/** STUDIO10 works; any other code fails the way the backend does. */
function fakeClient() {
  return {
    quote: vi.fn<QuoteClient["quote"]>(async (code) => {
      if (!code) return BASE;
      if (code.toUpperCase() === "STUDIO10") return WITH_STUDIO10;
      throw new Error("Coupon unavailable");
    }),
  };
}

async function applyCoupon(code: string) {
  await userEvent.type(screen.getByLabelText("Coupon code"), code);
  await userEvent.click(screen.getByRole("button", { name: "Apply" }));
}

describe("PriceSummary", () => {
  it("should_show_the_discount_and_new_total_when_a_valid_coupon_is_applied", async () => {
    render(<PriceSummary client={fakeClient()} onQuote={() => {}} />);
    await screen.findByTestId("total");

    await applyCoupon("studio10");

    expect({
      applied: (await screen.findByText(/applied/)).textContent,
      discount: screen.getByTestId("discount").textContent,
      total: screen.getByTestId("total").textContent,
    }).toEqual({
      applied: "STUDIO10 applied",
      discount: "−₹50",
      total: "₹545",
    });
  });

  it("should_show_a_friendly_error_and_keep_the_total_when_the_coupon_is_invalid", async () => {
    render(<PriceSummary client={fakeClient()} onQuote={() => {}} />);
    await screen.findByTestId("total");

    await applyCoupon("NOPE");

    expect({
      error: (await screen.findByRole("alert")).textContent,
      total: screen.getByTestId("total").textContent,
    }).toEqual({
      error: "This coupon isn't valid for your bag.",
      total: "₹600",
    });
  });

  it("should_requote_without_a_code_when_the_coupon_is_removed", async () => {
    const client = fakeClient();
    render(<PriceSummary client={client} onQuote={() => {}} />);
    await screen.findByTestId("total");
    await applyCoupon("STUDIO10");
    await screen.findByText(/applied/);

    await userEvent.click(
      screen.getByRole("button", { name: "Remove coupon" }),
    );

    expect({
      lastCode: client.quote.mock.calls.at(-1)?.[0],
      total: (await screen.findByText("₹600")).getAttribute("data-testid"),
    }).toEqual({ lastCode: "", total: "total" });
  });
});
