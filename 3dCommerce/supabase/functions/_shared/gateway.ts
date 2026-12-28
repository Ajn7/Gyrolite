import { createClient } from "npm:@supabase/supabase-js@2.80.0";
import Razorpay from "npm:razorpay@2.9.6";
export async function sandboxCheckout(
  order: { id: string; totals: { total: number; currency: string } },
  url: string,
) {
  const key = Deno.env.get("RAZORPAY_KEY_ID"),
    secret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!key?.startsWith("rzp_test_") || !secret)
    throw Error("Payment sandbox is not configured");
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const claim = await db.rpc("reserve_provider_order", { target: order.id });
  if (claim.error) throw claim.error;
  let ref = claim.data;
  const provider = new Razorpay({ key_id: key, key_secret: secret });
  if (ref === "reconcile") {
    const existing = await provider.orders.all({
      receipt: order.id,
    } as Parameters<typeof provider.orders.all>[0]);
    const match = existing.items.filter(
      (item) =>
        item.receipt === order.id &&
        Number(item.amount) === order.totals.total &&
        item.currency === order.totals.currency,
    );
    if (match.length !== 1)
      throw Error("Provider order is being reconciled. Retry shortly.");
    ref = match[0].id;
  } else if (ref === "create") {
    const created = await provider.orders.create({
      amount: order.totals.total,
      currency: order.totals.currency,
      receipt: order.id,
    });
    ref = created.id;
  } else
    return {
      key,
      order_id: ref,
      amount: order.totals.total,
      currency: order.totals.currency,
    };
  const bound = await db.rpc("bind_provider_order", {
    target: order.id,
    provider_ref: ref,
  });
  if (bound.error) throw bound.error;
  return {
    key,
    order_id: ref,
    amount: order.totals.total,
    currency: order.totals.currency,
  };
}
