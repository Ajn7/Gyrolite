import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { OrderConfirmed } from "./OrderConfirmed";
import { OrderList } from "./OrderList";
import { OrderDetailView } from "./OrderDetailView";
import type { OrderDetail, OrderSummary, OrdersClient } from "../client";

const PLACED: OrderSummary = {
  id: "order-1",
  reference: "GY-1042",
  status: "Confirmed",
  total: 60000,
  itemCount: 1,
  createdAt: "2026-12-31T10:00:00.000Z",
};

describe("OrderConfirmed", () => {
  it("should_show_the_reference_and_a_track_link_when_an_order_is_placed", () => {
    render(<OrderConfirmed order={PLACED} />);

    const track = screen.getByRole("link", { name: "Track order" });

    expect({
      heading: screen.getByRole("heading", { level: 1 }).textContent,
      reference: screen.getByText(/GY-1042/).textContent,
      href: track.getAttribute("href"),
    }).toEqual({
      heading: "Order placed",
      reference: "Order GY-1042",
      href: "/orders/order-1",
    });
  });
});

describe("OrderList", () => {
  it("should_show_an_empty_state_when_there_are_no_orders", async () => {
    const client = { orders: vi.fn<OrdersClient["orders"]>(async () => []) };
    render(<OrderList client={client} />);

    const heading = await screen.findByRole("heading", { name: "No orders yet" });

    expect(heading.tagName).toBe("H2");
  });

  it("should_list_orders_newest_first_with_status_and_total", async () => {
    const older = PLACED;
    const newer: OrderSummary = {
      ...PLACED,
      id: "order-2",
      reference: "GY-1043",
      status: "Shipped",
      total: 120000,
      itemCount: 2,
      createdAt: "2027-01-02T09:00:00.000Z",
    };
    const client = { orders: vi.fn<OrdersClient["orders"]>(async () => [older, newer]) };
    render(<OrderList client={client} />);

    const links = await screen.findAllByRole("link", { name: /GY-/ });

    expect(links.map((a) => [a.getAttribute("href"), a.textContent])).toEqual([
      ["/orders/order-2", "GY-1043Shipped2 items · ₹1,200"],
      ["/orders/order-1", "GY-1042Confirmed1 item · ₹600"],
    ]);
  });
});

describe("OrderDetailView", () => {
  it("should_mark_reached_steps_and_link_tracking_when_the_order_has_shipped", () => {
    const order: OrderDetail = {
      ...PLACED,
      status: "Shipped",
      address: "Asha K\nFlat 4B\nMG Road\nKochi, Kerala 682016\nMobile: +919876543210",
      history: [
        { status: "Awaiting payment", at: "2026-12-31T10:00:00.000Z" },
        { status: "Confirmed", at: "2026-12-31T10:01:00.000Z" },
        { status: "Processing", at: "2027-01-01T08:00:00.000Z" },
        { status: "Shipped", at: "2027-01-02T09:00:00.000Z" },
      ],
      courier: "BlueDart",
      tracking: "BD123456",
      trackingUrl: "https://example.com/track/BD123456",
    };
    render(<OrderDetailView order={order} />);

    const steps = within(screen.getByRole("list", { name: "Order progress" })).getAllByRole("listitem");
    const track = screen.getByRole("link", { name: "Track with BlueDart" });

    expect({
      steps: steps.map((li) => [li.dataset.step, li.dataset.state]),
      href: track.getAttribute("href"),
    }).toEqual({
      steps: [
        ["Confirmed", "done"],
        ["Processing", "done"],
        ["Shipped", "current"],
        ["Delivered", "todo"],
      ],
      href: "https://example.com/track/BD123456",
    });
  });
});
