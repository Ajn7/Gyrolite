import type { DesignProject } from "@/features/configurator/types";
import type {
  OrderDetail,
  OtpSent,
  OrderStatus,
  OrderSummary,
  PaymentOutcome,
  Quote,
  SavedAddress,
  StorefrontPrice,
} from "./client";

/** The only shipping zone configured today (private.settings.zone). */
const ZONE = "LOCAL";

/**
 * Shown when the backend has no price configured yet (storefront_price returns
 * null). A sample ₹499 unit price keeps "Price details" populated everywhere.
 */
const SAMPLE_PRICE: StorefrontPrice = {
  unitPrice: 49900,
  currency: "INR",
  shipping: 0,
  taxBps: 0,
};

/** True when a reply looks like a usable StorefrontPrice (has a unit price). */
function isStorefrontPrice(value: unknown): value is StorefrontPrice {
  return (
    !!value &&
    typeof value === "object" &&
    typeof (value as StorefrontPrice).unitPrice === "number" &&
    (value as StorefrontPrice).unitPrice > 0
  );
}

/** A parsed JSON body from /api/commerce. */
export type Reply = Record<string, unknown>;

/** How the client reaches /api/commerce. Faked in tests. */
export interface Transport {
  post(action: string, fields: Record<string, unknown>): Promise<Reply>;
  get(params?: Record<string, string>): Promise<Reply>;
}

export interface HttpClientDeps {
  transport: Transport;
  /** Open the gateway checkout (Razorpay) and resolve with how it ended. */
  openCheckout: (checkout: Record<string, unknown>) => Promise<PaymentOutcome>;
  loadDesign: (id: string) => Promise<DesignProject | null>;
  /** Upload artwork and build the order-ready design document. */
  prepare: (design: DesignProject) => Promise<unknown>;
}

/** A bag line stored on the account (public.cart_lines). */
export interface AccountBagLine {
  key: string;
  revisionId: string;
  name: string;
  size: string;
  color: string;
  qty: number;
}

interface ServerCartLine {
  id: string;
  quantity: number;
  revision_id: string;
  revisions: { name: string; size: string; shirtColor: string };
}

/** The order shape /api/commerce returns (subset the shopper screens use). */
interface ServerOrder {
  id: string;
  status: OrderStatus;
  totals: { total: number };
  line_details: { quantity: number }[] | null;
  created_at: string;
  address?: string;
  courier?: string | null;
  tracking?: string | null;
  tracking_url?: string | null;
  order_history?: { status: OrderStatus; created_at: string }[];
}

/** Short customer-facing order reference, e.g. "GY-3F2A9C1E". */
export const orderReference = (id: string) => "GY-" + id.slice(0, 8).toUpperCase();

function toSummary(order: ServerOrder): OrderSummary {
  return {
    id: order.id,
    reference: orderReference(order.id),
    status: order.status,
    total: order.totals.total,
    itemCount: (order.line_details ?? []).reduce((n, l) => n + l.quantity, 0),
    createdAt: order.created_at,
  };
}

export function createHttpClient({
  transport,
  openCheckout,
  loadDesign,
  prepare,
}: HttpClientDeps) {
  // Local stacks price "fixture" quotes; those are settled without Razorpay.
  let fixture = false;
  return {
    async sendOtp(phone: string): Promise<OtpSent> {
      const reply = await transport.post("otp-send", { phone });
      return typeof reply.demoCode === "string" ? { demoCode: reply.demoCode } : {};
    },
    async verifyOtp(phone: string, code: string) {
      const reply = await transport.post("otp-verify", { phone, token: code });
      return { isNew: Boolean(reply.isNew) };
    },
    async saveProfile(name: string) {
      await transport.post("profile", {
        display_name: name,
        whatsapp: "",
        consent: "off",
      });
    },
    async addresses(): Promise<SavedAddress[]> {
      return ((await transport.get()).addresses as SavedAddress[] | undefined) ?? [];
    },
    async saveAddress(input: { label: string; address: string; isDefault: boolean }) {
      await transport.post("address", {
        label: input.label,
        address: input.address,
        default: input.isDefault ? "on" : "off",
      });
      // save_address returns nothing: read the list back to get the new row.
      const saved = (await this.addresses()).find(
        (a) => a.label === input.label && a.address === input.address,
      );
      if (!saved) throw new Error("Address saved, but could not be reloaded. Refresh and retry.");
      return saved;
    },
    async orders(): Promise<OrderSummary[]> {
      const page = await transport.get();
      return ((page.orders as ServerOrder[] | undefined) ?? []).map(toSummary);
    },
    async order(id: string): Promise<OrderDetail | null> {
      const page = await transport.get({ order: id });
      const found = (page.orders as ServerOrder[] | undefined)?.[0];
      if (!found) return null;
      return {
        ...toSummary(found),
        address: found.address ?? "",
        history: (found.order_history ?? []).map((h) => ({ status: h.status, at: h.created_at })),
        courier: found.courier ?? null,
        tracking: found.tracking ?? null,
        trackingUrl: found.tracking_url ?? null,
      };
    },
    async addToAccountBag(designId: string, size: string, qty: number) {
      const design = await loadDesign(designId);
      if (!design) throw new Error("This design is no longer saved in this browser.");
      const prepared = await prepare({ ...design, size });
      await transport.post("bag-add", { design: prepared, quantity: qty });
    },
    async accountBag(): Promise<AccountBagLine[]> {
      const page = await transport.get();
      return ((page.cart as ServerCartLine[] | undefined) ?? []).map((line) => ({
        key: line.id,
        revisionId: line.revision_id,
        name: line.revisions.name,
        size: line.revisions.size,
        color: line.revisions.shirtColor,
        qty: line.quantity,
      }));
    },
    /** Quantity 0 removes the line (change_cart). */
    async setAccountQty(line: Pick<AccountBagLine, "key" | "revisionId">, qty: number) {
      await transport.post("cart", { line: line.key, revision: line.revisionId, quantity: qty });
    },
    async price(): Promise<StorefrontPrice> {
      // Fall back to a sample price when the backend has none configured, so the
      // bag and checkout always show "Price details" instead of a blank panel.
      try {
        const reply = await transport.post("price", {});
        return isStorefrontPrice(reply) ? reply : SAMPLE_PRICE;
      } catch {
        return SAMPLE_PRICE;
      }
    },
    async signedIn() {
      return Boolean((await transport.get()).user);
    },
    async removeAddress(id: string) {
      await transport.post("remove-address", { target: id });
    },
    async quote(code: string): Promise<Quote> {
      const reply = await transport.post("quote", { zone: ZONE, code });
      const quote = reply.result as Quote;
      fixture = quote.fixture === true;
      return quote;
    },
    async createOrder(requestId: string, quote: Quote, address: string) {
      const reply = await transport.post("order", { key: requestId, quote, address });
      return reply.result as string;
    },
    async pay(orderId: string): Promise<PaymentOutcome> {
      if (fixture) {
        await transport.post("fixture-payment", { order: orderId });
        return "paid";
      }
      const reply = await transport.post("sandbox-checkout", { order: orderId });
      return openCheckout(reply.checkout as Record<string, unknown>);
    },
  };
}
