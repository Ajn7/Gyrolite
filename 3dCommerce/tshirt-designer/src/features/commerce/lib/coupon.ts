/** Backend coupon errors (see private.calculate_quote) mapped to shopper text. */
const MESSAGES: Record<string, string> = {
  "Coupon exhausted": "This coupon has been fully used.",
  "Coupon unavailable": "This coupon isn't valid for your bag.",
  "Customer coupon limit reached": "You've already used this coupon.",
};

const FALLBACK = "Couldn't apply this coupon. Please try again.";

/** Turn a backend coupon error into text a shopper understands. */
export function couponMessage(backendError: string): string {
  return MESSAGES[backendError] ?? FALLBACK;
}
