import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BagView, type BagViewProps } from "./BagView";

const LINE = {
  key: "d1/M",
  name: "Sunset tee",
  size: "M",
  color: "#1c1c1e",
  qty: 2,
};
const PRICE = {
  unitPrice: 50000,
  currency: "INR",
  shipping: 5000,
  taxBps: 1000,
};

function renderBag(overrides: Partial<BagViewProps> = {}) {
  const props: BagViewProps = {
    lines: [],
    price: PRICE,
    onQty: vi.fn(),
    onRemove: vi.fn(),
    onCheckout: vi.fn(),
    ...overrides,
  };
  render(<BagView {...props} />);
  return props;
}

describe("BagView", () => {
  it("should_invite_to_design_when_the_bag_is_empty", () => {
    renderBag({ lines: [] });

    const link = screen.getByRole("link", { name: "Start designing" });

    expect({
      heading: screen.getByRole("heading", { level: 1 }).textContent,
      href: link.getAttribute("href"),
    }).toEqual({ heading: "Your bag is empty", href: "/configurator" });
  });

  it("should_show_name_size_and_line_price_when_bag_has_a_line", () => {
    renderBag({ lines: [LINE] });

    const row = within(screen.getByRole("listitem"));

    expect({
      name: row.getByRole("heading").textContent,
      size: row.getByText(/^Size/).textContent,
      price: row.getByTestId("line-price").textContent,
    }).toEqual({ name: "Sunset tee", size: "Size M", price: "₹1,000" });
  });

  it("should_report_the_new_qty_when_a_quantity_is_chosen", async () => {
    const props = renderBag({ lines: [LINE] });

    await userEvent.selectOptions(
      screen.getByLabelText("Quantity for Sunset tee"),
      "3",
    );

    expect(props.onQty).toHaveBeenCalledWith("d1/M", 3);
  });

  it("should_sum_every_line_in_the_subtotal", () => {
    renderBag({
      lines: [
        LINE,
        { ...LINE, key: "d2/L", name: "Wave tee", size: "L", qty: 1 },
      ],
    });

    const subtotal = screen.getByTestId("bag-subtotal");

    expect(subtotal.textContent).toBe("₹1,500");
  });

  it("should_report_the_line_when_remove_is_clicked", async () => {
    const props = renderBag({ lines: [LINE] });

    await userEvent.click(
      screen.getByRole("button", { name: "Remove Sunset tee" }),
    );

    expect(props.onRemove).toHaveBeenCalledWith("d1/M");
  });

  it("should_start_checkout_when_place_order_is_clicked", async () => {
    const props = renderBag({ lines: [LINE] });

    await userEvent.click(screen.getByRole("button", { name: "Place order" }));

    expect(props.onCheckout).toHaveBeenCalledTimes(1);
  });
});
