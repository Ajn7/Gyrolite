/** `demoCode` is set when the server runs in demo mode (no SMS sent). */
export interface OtpSent {
  demoCode?: string;
}

/** Everything the shopper screens need from the backend. Faked in tests. */
export interface CommerceClient {
  /** Send a 6-digit OTP by SMS to an E.164 number. */
  sendOtp(phone: string): Promise<OtpSent>;
  /** Verify the OTP; `isNew` is true when the account has no name yet. */
  verifyOtp(phone: string, code: string): Promise<{ isNew: boolean }>;
  /** Save the customer's display name (first login only). */
  saveProfile(name: string): Promise<void>;
}

/** Display prices for the storefront, in paise. */
export interface StorefrontPrice {
  unitPrice: number;
  currency: string;
  shipping: number;
  taxBps: number;
}

/** Server-computed checkout totals (paise), as returned by checkout_quote. */
export interface Quote {
  quoteId: string;
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
  coupon: string | null;
  [extra: string]: unknown;
}

export interface QuoteClient {
  /** Price the signed-in customer's bag, optionally with a coupon code. */
  quote(code: string): Promise<Quote>;
}

/** A saved delivery address (public.addresses). */
export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  is_default: boolean;
}

export interface AddressClient {
  addresses(): Promise<SavedAddress[]>;
  saveAddress(input: {
    label: string;
    address: string;
    isDefault: boolean;
  }): Promise<SavedAddress>;
  removeAddress(id: string): Promise<void>;
}

export type PaymentOutcome = "paid" | "failed" | "dismissed";

export interface PaymentClient {
  /** Create (or, for the same requestId, return) the order for a quote. */
  createOrder(requestId: string, quote: Quote, address: string): Promise<string>;
  /** Open the payment gateway for an order and report how it ended. */
  pay(orderId: string): Promise<PaymentOutcome>;
}

export type OrderStatus =
  | "Awaiting payment"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Expired";

/** One order in the customer's order list. */
export interface OrderSummary {
  id: string;
  /** Human reference shown to the customer, e.g. "GY-1042". */
  reference: string;
  status: OrderStatus;
  total: number;
  itemCount: number;
  createdAt: string;
}

/** Full order for the details page. */
export interface OrderDetail extends OrderSummary {
  address: string;
  history: { status: OrderStatus; at: string }[];
  courier: string | null;
  tracking: string | null;
  trackingUrl: string | null;
}

export interface OrdersClient {
  orders(): Promise<OrderSummary[]>;
  order(id: string): Promise<OrderDetail | null>;
}
