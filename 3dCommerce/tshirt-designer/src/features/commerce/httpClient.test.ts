import { describe, expect, it, vi } from "vitest";
import { createHttpClient, type Reply, type Transport } from "./httpClient";

function fakeTransport(replies: Record<string, Reply> = {}, page: Reply = {}) {
  const post = vi.fn<Transport["post"]>(async (action) => replies[action] ?? {});
  const get = vi.fn<Transport["get"]>(async () => page);
  return { post, get };
}

const build = (transport: Transport, extra = {}) =>
  createHttpClient({
    transport,
    openCheckout: vi.fn(),
    loadDesign: vi.fn(),
    prepare: vi.fn(),
    ...extra,
  });

describe("createHttpClient", () => {
  it("should_post_otp_send_with_the_phone_when_sending_an_otp", async () => {
    const transport = fakeTransport();

    await build(transport).sendOtp("+919876543210");

    expect(transport.post).toHaveBeenCalledWith("otp-send", { phone: "+919876543210" });
  });

  it("should_report_a_new_account_when_the_server_says_the_profile_is_missing", async () => {
    const transport = fakeTransport({ "otp-verify": { isNew: true } });

    const result = await build(transport).verifyOtp("+919876543210", "123456");

    expect(result).toEqual({ isNew: true });
  });

  it("should_post_the_name_without_whatsapp_consent_when_saving_the_profile", async () => {
    const transport = fakeTransport();

    await build(transport).saveProfile("Asha K");

    expect(transport.post).toHaveBeenCalledWith("profile", {
      display_name: "Asha K",
      whatsapp: "",
      consent: "off",
    });
  });

  it("should_quote_the_local_zone_with_the_code_when_pricing_the_bag", async () => {
    const quote = { quoteId: "q1", subtotal: 100000, discount: 0, tax: 10000, shipping: 5000, total: 115000, coupon: null };
    const transport = fakeTransport({ quote: { result: quote } });

    const result = await build(transport).quote("SAVE10");

    expect(transport.post).toHaveBeenCalledWith("quote", { zone: "LOCAL", code: "SAVE10" });
    expect(result).toEqual(quote);
  });

  it("should_return_the_order_id_when_creating_an_order", async () => {
    const quote = { quoteId: "q1", subtotal: 1, discount: 0, tax: 0, shipping: 0, total: 1, coupon: null };
    const transport = fakeTransport({ order: { result: "order-1" } });

    const id = await build(transport).createOrder("req-1", quote, "Asha K\nMG Road");

    expect(transport.post).toHaveBeenCalledWith("order", { key: "req-1", quote, address: "Asha K\nMG Road" });
    expect(id).toBe("order-1");
  });

  it("should_open_the_gateway_with_the_sandbox_checkout_when_paying", async () => {
    const checkout = { key: "rzp_test_x", order_id: "order_rzp", amount: 60000, currency: "INR" };
    const transport = fakeTransport({ "sandbox-checkout": { checkout } });
    const openCheckout = vi.fn(async () => "paid" as const);

    const outcome = await build(transport, { openCheckout }).pay("order-1");

    expect(transport.post).toHaveBeenCalledWith("sandbox-checkout", { order: "order-1" });
    expect(openCheckout).toHaveBeenCalledWith(checkout);
    expect(outcome).toBe("paid");
  });

  it("should_confirm_with_the_local_fixture_when_the_last_quote_is_a_fixture", async () => {
    const quote = { quoteId: "q1", subtotal: 1, discount: 0, tax: 0, shipping: 0, total: 1, coupon: null, fixture: true };
    const transport = fakeTransport({ quote: { result: quote } });
    const openCheckout = vi.fn();
    const client = build(transport, { openCheckout });
    await client.quote("");

    const outcome = await client.pay("order-1");

    expect(transport.post).toHaveBeenLastCalledWith("fixture-payment", { order: "order-1" });
    expect(openCheckout).not.toHaveBeenCalled();
    expect(outcome).toBe("paid");
  });

  it("should_list_the_saved_addresses_from_the_account_page", async () => {
    const saved = [{ id: "a1", label: "Home", address: "Asha K\nMG Road", is_default: true }];
    const transport = fakeTransport({}, { addresses: saved });

    const addresses = await build(transport).addresses();

    expect(addresses).toEqual(saved);
  });

  it("should_return_the_stored_address_when_saving_a_new_address", async () => {
    const stored = { id: "a2", label: "Work", address: "Asha K\nInfopark", is_default: false };
    const transport = fakeTransport({}, {
      addresses: [{ id: "a1", label: "Home", address: "Asha K\nMG Road", is_default: true }, stored],
    });

    const saved = await build(transport).saveAddress({ label: "Work", address: "Asha K\nInfopark", isDefault: false });

    expect(transport.post).toHaveBeenCalledWith("address", { label: "Work", address: "Asha K\nInfopark", default: "off" });
    expect(saved).toEqual(stored);
  });

  it("should_fail_with_a_retry_hint_when_the_saved_address_cannot_be_reloaded", async () => {
    const transport = fakeTransport({}, { addresses: [] });

    const saving = build(transport).saveAddress({ label: "Work", address: "Asha K\nInfopark", isDefault: true });

    await expect(saving).rejects.toThrow("Address saved, but could not be reloaded. Refresh and retry.");
  });

  it("should_map_server_orders_to_summaries_when_listing_orders", async () => {
    const transport = fakeTransport({}, {
      orders: [{
        id: "3f2a9c1e-0000-4000-8000-000000000001",
        status: "Confirmed",
        totals: { total: 115000 },
        line_details: [{ quantity: 2 }, { quantity: 1 }],
        created_at: "2026-12-30T10:00:00Z",
      }],
    });

    const orders = await build(transport).orders();

    expect(orders).toEqual([{
      id: "3f2a9c1e-0000-4000-8000-000000000001",
      reference: "GY-3F2A9C1E",
      status: "Confirmed",
      total: 115000,
      itemCount: 3,
      createdAt: "2026-12-30T10:00:00Z",
    }]);
  });

  it("should_fetch_one_order_with_history_and_tracking_when_opening_details", async () => {
    const transport = fakeTransport({}, {
      orders: [{
        id: "3f2a9c1e-0000-4000-8000-000000000001",
        status: "Shipped",
        totals: { total: 115000 },
        line_details: [{ quantity: 1 }],
        created_at: "2026-12-30T10:00:00Z",
        address: "Asha K\nMG Road",
        courier: "Delhivery",
        tracking: "DL123",
        tracking_url: "https://track.example/DL123",
        order_history: [{ status: "Confirmed", created_at: "2026-12-30T10:05:00Z" }],
      }],
    });

    const order = await build(transport).order("3f2a9c1e-0000-4000-8000-000000000001");

    expect(transport.get).toHaveBeenCalledWith({ order: "3f2a9c1e-0000-4000-8000-000000000001" });
    expect(order).toMatchObject({
      reference: "GY-3F2A9C1E",
      address: "Asha K\nMG Road",
      courier: "Delhivery",
      tracking: "DL123",
      trackingUrl: "https://track.example/DL123",
      history: [{ status: "Confirmed", at: "2026-12-30T10:05:00Z" }],
    });
  });

  it("should_return_null_when_the_order_is_not_found", async () => {
    const transport = fakeTransport({}, { orders: [] });

    const order = await build(transport).order("missing");

    expect(order).toBeNull();
  });

  it("should_prepare_the_local_design_in_the_chosen_size_when_moving_it_to_the_account_bag", async () => {
    const transport = fakeTransport();
    const design = { id: "d1", name: "Tee", size: "M" };
    const loadDesign = vi.fn(async () => design);
    const prepare = vi.fn(async (d: { size: string }) => ({ prepared: d.size }));

    await build(transport, { loadDesign, prepare }).addToAccountBag("d1", "XL", 2);

    expect(prepare).toHaveBeenCalledWith({ id: "d1", name: "Tee", size: "XL" });
    expect(transport.post).toHaveBeenCalledWith("bag-add", { design: { prepared: "XL" }, quantity: 2 });
  });

  it("should_fail_clearly_when_the_design_is_missing_from_this_browser", async () => {
    const transport = fakeTransport();
    const loadDesign = vi.fn(async () => null);

    const moving = build(transport, { loadDesign }).addToAccountBag("gone", "M", 1);

    await expect(moving).rejects.toThrow("This design is no longer saved in this browser.");
  });

  it("should_map_the_account_cart_to_bag_lines", async () => {
    const transport = fakeTransport({}, {
      cart: [{ id: "l1", quantity: 2, revision_id: "r1", revisions: { name: "Tee", size: "L", shirtColor: "#1c1c1e" } }],
    });

    const lines = await build(transport).accountBag();

    expect(lines).toEqual([{ key: "l1", revisionId: "r1", name: "Tee", size: "L", color: "#1c1c1e", qty: 2 }]);
  });

  it("should_post_the_cart_change_when_setting_an_account_line_quantity", async () => {
    const transport = fakeTransport();

    await build(transport).setAccountQty({ key: "l1", revisionId: "r1" }, 0);

    expect(transport.post).toHaveBeenCalledWith("cart", { line: "l1", revision: "r1", quantity: 0 });
  });

  it("should_return_the_storefront_price", async () => {
    const price = { unitPrice: 50000, currency: "INR", shipping: 5000, taxBps: 1000 };
    const transport = fakeTransport({ price });

    expect(await build(transport).price()).toEqual(price);
  });

  it("should_report_signed_in_when_the_account_page_has_a_user", async () => {
    const transport = fakeTransport({}, { user: "+919876543210" });

    expect(await build(transport).signedIn()).toBe(true);
  });

  it("should_fall_back_to_empty_values_when_the_server_omits_optional_fields", async () => {
    const bare = { id: "abcdef12-0000", status: "Confirmed", totals: { total: 1 }, line_details: null, created_at: "t" };
    const transport = fakeTransport({}, { orders: [bare] });
    const client = build(transport);

    const order = await client.order("abcdef12-0000");
    const empty = build(fakeTransport());

    expect(order).toMatchObject({ itemCount: 0, address: "", history: [], courier: null, tracking: null, trackingUrl: null });
    expect(await empty.orders()).toEqual([]);
    expect(await empty.accountBag()).toEqual([]);
    expect(await empty.addresses()).toEqual([]);
    expect(await empty.signedIn()).toBe(false);
    expect(await empty.verifyOtp("+919876543210", "123456")).toEqual({ isNew: false });
  });

  it("should_post_remove_address_with_the_id_when_deleting_an_address", async () => {
    const transport = fakeTransport();

    await build(transport).removeAddress("a1");

    expect(transport.post).toHaveBeenCalledWith("remove-address", { target: "a1" });
  });

  it("should_return_the_demo_code_when_the_server_is_in_demo_mode", async () => {
    const transport = fakeTransport({ "otp-send": { ok: true, demoCode: "123456" } });

    const sent = await build(transport).sendOtp("+917736708030");

    expect(sent).toEqual({ demoCode: "123456" });
  });
});
