import { createClient } from "npm:@supabase/supabase-js@2.80.0";
export function commerce(admin: boolean) {
  return async (req: Request) => {
    const reply = (value: unknown, status = 200) =>
      Response.json(value, {
        status,
        headers: { "cache-control": "no-store" },
      });
    if (req.method !== "POST") return reply({ error: "Use POST" }, 405);
    const url = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: {
        headers: { Authorization: req.headers.get("Authorization") ?? "" },
      },
    });
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user) return reply({ error: "Sign in required" }, 401);
    const gate = await db.rpc(admin ? "is_gyrolite_admin" : "is_customer");
    if (!gate.data) return reply({ error: "Access denied" }, 403);
    try {
      const b = await req.json();
      let result;
      if (!admin && b.action === "profile")
        result = await db.rpc("save_profile", {
          display_name: b.display_name,
          whatsapp: b.whatsapp,
          consent: b.consent === "on",
        });
      else if (!admin && ["address", "remove-address"].includes(b.action))
        result = await db.rpc("save_address", {
          target: b.target || null,
          label: b.label,
          address: b.address,
          make_default: b.default === "on",
          remove: b.action === "remove-address",
        });
      else if (admin && b.action === "coupon")
        result = await db.rpc("manage_coupon", {
          code: b.code,
          bps: Number(b.percent) * 100,
          cap: Number(b.cap),
          minimum: Number(b.minimum),
          capacity: Number(b.capacity),
          starts_at: b.starts,
          ends_at: b.ends,
          enabled: b.enabled === "on",
          fixed: b.fixed ? Number(b.fixed) : null,
          customer_limit: b.customerLimit ? Number(b.customerLimit) : null,
        });
      else if (admin && ["report", "workbook"].includes(b.action)) {
        const { report } = await import("./report.ts");
        return reply(await report(db, b));
      } else if (admin && b.action === "advance")
        result = await db.rpc("advance_order", {
          target: b.order,
          expected_version: b.version,
          next_status: b.next,
        });
      else if (b.action === "share") result=await db.rpc("share_order_update",{target:b.order,kind:b.kind,channel:b.channel,operation:b.operation});
      else if (admin && ["dispatch","correct"].includes(b.action))
        result = await db.rpc(b.action==="correct"?"correct_shipment":"dispatch_order", {
          target: b.order,
          expected_version: b.version,
          carrier: b.courier,
          number: b.tracking,
          link: b.url,
        });
      else if (!admin && b.action === "replace-line")
        result = await db.rpc("replace_cart_revision", {
          line_id: b.line,
          expected_revision: b.expected,
          design: b.design,
        });
      else if (!admin && b.action === "save-revision")
        result = await db.rpc("save_design_revision", {
          design: b.design,
          expected_version: b.version,
        });
      else if (!admin && b.action === "import") {
        const result = await db.rpc("import_design_to_cart", {
          design: b.design,
        });
        if (result.error) throw result.error;
        return reply({ ok: true });
      } else if (!admin && b.action === "bag-add")
        result = await db.rpc("add_design_to_bag", {
          design: b.design,
          qty: b.quantity,
        });
      else if (!admin && b.action === "cart")
        result = await db.rpc("change_cart", {
          line: b.line,
          revision: b.revision,
          qty: b.quantity,
        });
      else if (!admin && b.action === "quote")
        result = await db.rpc("checkout_quote", { zone: b.zone, code: b.code });
      else if (!admin && b.action === "order")
        result = await db.rpc("create_order_and_reserve_coupon", {
          request_id: b.key,
          quote: b.quote,
          address: b.address,
          billing: b.billing || null,
        });
      else if (!admin && b.action === "sandbox-checkout") {
        const { data: order } = await db
          .from("orders")
          .select("id,totals")
          .eq("id", b.order)
          .eq("status", "Awaiting payment")
          .single();
        if (!order) return reply({ error: "Order unavailable" }, 404);
        const { sandboxCheckout } = await import("./gateway.ts");
        return reply({ checkout: await sandboxCheckout(order, url) });
      } else if (
        !admin &&
        ["fixture-payment", "fixture-decline"].includes(b.action)
      ) {
        if (
          Deno.env.get("GYROLITE_LOCAL_FIXTURES") !== "true" ||
          !["kong", "127.0.0.1", "localhost"].includes(new URL(url).hostname)
        )
          return reply({ error: "Fixture payments disabled" }, 403);
        const { data: order } = await db
          .from("orders")
          .select("totals")
          .eq("id", b.order)
          .single();
        if (!order || !order.totals.fixture)
          return reply({ error: "Fixture order unavailable" }, 404);
        const trusted = createClient(
          url,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        );
        result =
          b.action === "fixture-decline"
            ? await trusted.rpc("fixture_decline", { target: b.order })
            : await trusted.rpc("apply_verified_payment", {
                target: b.order,
                event_key: "local-" + b.order,
                capture: "fixture-" + b.order,
                amount: order.totals.total,
                currency: order.totals.currency,
              });
      } else return reply({ error: "Unknown operation" }, 422);
      if (result.error) throw result.error;
      return reply({ result: result.data });
    } catch (cause) {
      const e = cause as { message?: string; code?: string };
      return reply(
        { error: e.message ?? "Invalid request" },
        e.code === "40001" ? 409 : 422,
      );
    }
  };
}
