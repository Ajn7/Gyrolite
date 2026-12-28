import { createClient } from "npm:@supabase/supabase-js@2.80.0";
import { validateWebhookSignature } from "npm:razorpay@2.9.6/dist/utils/razorpay-utils.js";
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  const merchant = Deno.env.get("RAZORPAY_ACCOUNT_ID");
  if (
    !secret ||
    !merchant ||
    !Deno.env.get("RAZORPAY_KEY_ID")?.startsWith("rzp_test_")
  )
    return new Response(null, { status: 503 });
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature");
  const event = req.headers.get("x-razorpay-event-id");
  if (!event || !signature || !validateWebhookSignature(raw, signature, secret))
    return new Response(null, { status: 403 });
  const payload = JSON.parse(raw);
  const p = payload.payload?.payment?.entity;
  if (payload.account_id !== merchant)
    return new Response(null, { status: 403 });
  if (payload.event !== "payment.captured")
    return new Response(null, { status: 204 });
  if (!p || p.status !== "captured" || !p.captured)
    return new Response(null, { status: 422 });
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const result = await db.rpc("settle_provider_order", {
    provider_ref: p.order_id,
    event_key: event,
    capture: p.id,
    amount: p.amount,
    currency: p.currency,
  });
  return new Response(null, { status: result.error ? 409 : 204 });
});
