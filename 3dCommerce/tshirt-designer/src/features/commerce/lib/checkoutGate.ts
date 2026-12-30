export type CheckoutStep = "bag" | "login" | "address" | "payment";

export interface CheckoutState {
  signedIn: boolean;
  bagCount: number;
  addressId: string | null;
}

/** The step the shopper may actually see when they ask for `wanted`. */
export function allowedStep(
  wanted: CheckoutStep,
  state: CheckoutState,
): CheckoutStep {
  if (state.bagCount === 0) return "bag";
  if (wanted !== "bag" && !state.signedIn) return "login";
  if (wanted === "payment" && !state.addressId) return "address";
  return wanted;
}
