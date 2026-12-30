import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { demoOtpCode, demoSignIn } from "./demoOtp";

export type App = "customer" | "admin";
export function connection(app: App) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new Error(
      "Local services need setup. Run npm run setup:local after supabase start.",
    );
  const jar = cookies();
  return createServerClient(url, key, {
    cookieOptions: { name: "gyrolite-" + app, sameSite: "lax", httpOnly: true },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) =>
        values.forEach(({ name, value, options }) =>
          jar.set(name, value, { ...options, httpOnly: true }),
        ),
    },
  });
}

// Next rewrites loopback hosts in request.url to "localhost". Restore the host the
// browser used so origin checks and auth redirects match it. Other hosts are left
// alone: a client-supplied Host header must not choose where auth links point.
export function requestOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? "";
  return url.hostname === "localhost" &&
    /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
    ? url.protocol + "//" + host
    : url.origin;
}

export function api(app: App) {
  return async function handler(request: Request) {
    const url = new URL(request.url);
    const origin = requestOrigin(request);
    const requestId = crypto.randomUUID();
    const reply = (body: unknown, status = 200) =>
      NextResponse.json(body, {
        status,
        headers: { "Cache-Control": "no-store", "X-Request-Id": requestId },
      });
    if (
      request.method === "POST" &&
      request.headers.get("origin") !== origin
    )
      return reply({ error: "Origin denied" }, 403);
    try {
      const db = connection(app);
      const data = request.method === "POST" ? await request.json() : {};
      const action = data.action;
      if (action === "login") {
        const { error } = await db.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });
        if (error) return reply({ error: error.message }, 401);
      }
      if (action === "logout") {
        await db.auth.signOut({ scope: "local" });
        return reply({ ok: true });
      }
      const demoCode = app === "customer" ? demoOtpCode(process.env) : null;
      if (demoCode && action === "otp-send")
        // Demo mode: no SMS. The login screen shows the fixed code.
        return reply({ ok: true, demoCode });
      if (demoCode && action === "otp-verify") {
        const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
        if (!secret)
          return reply(
            {
              error:
                "Demo OTP needs SUPABASE_SERVICE_ROLE_KEY in tshirt-designer/.env.local.",
            },
            503,
          );
        const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secret, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        try {
          await demoSignIn(data.phone, data.token, {
            code: demoCode,
            secret,
            signIn: (credentials) => db.auth.signInWithPassword(credentials),
            createUser: (user) => admin.auth.admin.createUser(user),
          });
        } catch (error) {
          return reply({ error: (error as Error).message }, 401);
        }
        const profile = await db
          .from("profiles")
          .select("display_name")
          .maybeSingle();
        return reply({ isNew: !profile.data });
      }
      if (app === "customer" && action === "otp-send") {
        const { error } = await db.auth.signInWithOtp({ phone: data.phone });
        return error
          ? reply({ error: error.message }, 422)
          : reply({ ok: true });
      }
      if (app === "customer" && action === "otp-verify") {
        const { error } = await db.auth.verifyOtp({
          phone: data.phone,
          token: data.token,
          type: "sms",
        });
        if (error) return reply({ error: error.message }, 401);
        const profile = await db
          .from("profiles")
          .select("display_name")
          .maybeSingle();
        return reply({ isNew: !profile.data });
      }
      if (app === "customer" && action === "price") {
        const price = await db.rpc("storefront_price");
        if (price.error) throw price.error;
        return reply(price.data);
      }
      const callback =
        origin +
        (app === "customer" ? "/auth/callback" : "/auth/admin-callback");
      if (
        app === "customer" &&
        ["register", "recover", "resend", "google"].includes(action)
      ) {
        if (action === "google") {
          const { data: result, error } = await db.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: callback },
          });
          return error
            ? reply({ error: error.message }, 422)
            : reply({ url: result.url });
        }
        const result =
          action === "register"
            ? await db.auth.signUp({
                email: data.email,
                password: data.password,
                options: { emailRedirectTo: callback },
              })
            : action === "recover"
              ? await db.auth.resetPasswordForEmail(data.email, {
                  redirectTo: callback + "?reset=1",
                })
              : await db.auth.resend({
                  type: "signup",
                  email: data.email,
                  options: { emailRedirectTo: callback },
                });
        return result.error
          ? reply({ error: result.error.message }, 422)
          : reply({ notice: "Check your local inbox for the account link." });
      }
      const {
        data: { user },
      } = await db.auth.getUser();
      if (!user)
        return request.method === "GET"
          ? reply({ user: null })
          : reply({ error: "Sign in to continue" }, 401);
      if (app === "admin") {
        const member = await db.rpc("is_admin_identity");
        if (member.error || !member.data)
          return reply(
            {
              error:
                "Administrator account required. Sign out to switch accounts.",
            },
            403,
          );
        if (action === "enroll") {
          const old = await db.auth.mfa.listFactors();
          for (const factor of old.data?.all ?? [])
            if (factor.status === "unverified")
              await db.auth.mfa.unenroll({ factorId: factor.id });
          const result = await db.auth.mfa.enroll({
            factorType: "totp",
            friendlyName: "Gyrolite admin",
          });
          return result.error
            ? reply({ error: result.error.message }, 422)
            : reply({ factor: result.data.id, qr: result.data.totp.qr_code });
        }
        if (action === "verify") {
          const result = await db.auth.mfa.challengeAndVerify({
            factorId: data.factor,
            code: data.code,
          });
          if (result.error) return reply({ error: result.error.message }, 403);
        }
        const auth = await db.rpc("is_gyrolite_admin");
        if (auth.error) throw auth.error;
        if (!auth.data) {
          const result = await db.auth.mfa.listFactors();
          return reply({
            user: user.email,
            mfa: true,
            factor: result.data?.totp[0]?.id,
          });
        }
      } else {
        const allowed = await db.rpc("is_customer");
        if (allowed.error) throw allowed.error;
        if (!allowed.data)
          return reply({ error: "Verified customer account required" }, 403);
      }
      if (action === "password") {
        if (app === "admin") {
          const verified = await db.auth.signInWithPassword({
            email: user.email!,
            password: data.current,
          });
          if (verified.error)
            return reply({ error: "Current password required" }, 403);
          // Re-auth creates a new AAL1 session. Require the enrolled factor again.
          const factors = await db.auth.mfa.listFactors();
          const factor = factors.data?.totp[0];
          if (
            !factor ||
            (
              await db.auth.mfa.challengeAndVerify({
                factorId: factor.id,
                code: data.otp,
              })
            ).error
          )
            return reply({ error: "Authenticator code required" }, 403);
        }
        const { error } = await db.auth.updateUser({ password: data.password });
        if (error) return reply({ error: error.message }, 422);
        if (app === "admin") await db.rpc("invalidate_admin_sessions");
        await db.auth.signOut({ scope: "global" });
        return reply({ notice: "Password updated. Sign in again." });
      }
      if (request.method === "GET" || ["login", "verify"].includes(action)) {
        const page = Number(url.searchParams.get("page") ?? 0);
        if (!Number.isSafeInteger(page) || page < 0 || page > 10000)
          return reply({ error: "Invalid page" }, 422);
        let query = db
          .from("orders")
          .select(
            "id,address,billing_address,contact_email,contact_phone,line_details,lines,totals,status,invoice_number,courier,tracking,tracking_url,version,created_at,order_history(status,created_at),payment_attempts(reference,status,currency,amount,created_at)",
          )
          .order("created_at", { ascending: false })
          .order("id");
        const order = url.searchParams.get("order");
        if (order) query = query.eq("id", order);
        const orders = await query.range(page * 25, page * 25 + 24);
        if (orders.error) throw orders.error;
        if (app === "admin") {
          const overview = await db.rpc("admin_overview");
          if (overview.error) throw overview.error;
          const coupons = await db.from("coupons").select("code").order("code");
          if (coupons.error) throw coupons.error;
          return reply({
            user: user.email,
            orders: orders.data,
            overview: overview.data,
            codes: coupons.data.map((c) => c.code),
          });
        }
        const [profile, addresses] = await Promise.all([
          db.from("profiles").select("*").maybeSingle(),
          db.from("addresses").select("*").order("label"),
        ]);
        if (profile.error || addresses.error)
          throw profile.error || addresses.error;
        const revisions = await db
          .from("revisions")
          .select("id,source_id,version,document->name")
          .order("created_at", { ascending: false })
          .limit(100);
        if (revisions.error) throw revisions.error;
        const cart = await db
          .from("cart_lines")
          .select(
            "id,quantity,revision_id,revisions(document->name,document->size,document->shirtColor)",
          )
          .order("id");
        if (cart.error) throw cart.error;
        return reply({
          user: user.email || user.phone,
          orders: orders.data,
          cart: cart.data,
          revisions: revisions.data,
          profile: profile.data,
          addresses: addresses.data,
        });
      }
      if (app === "customer" && action === "revision") {
        const result = await db
          .from("revisions")
          .select("id,version,document")
          .eq("id", data.id)
          .maybeSingle();
        if (result.error || !result.data)
          return reply({ error: "Design revision unavailable" }, 404);
        return reply(result.data);
      }
      if (action === "files") {
        const result = await db.rpc("order_files", { target: data.order });
        return result.error
          ? reply({ error: result.error.message }, 422)
          : reply({ files: result.data });
      }
      if (
        action === "download" ||
        (app === "customer" &&
          ["start-upload", "finalize-upload", "read-original"].includes(action))
      ) {
        const result = await db.functions.invoke("asset-access", {
          body: data,
        });
        return result.error
          ? reply({ error: "Download unavailable" }, 404)
          : reply(result.data);
      }
      const target = app === "customer" ? "customer-api" : "admin-api";
      const { data: result, error } = await db.functions.invoke(target, {
        body: data,
      });
      if (error) {
        const response = error.context;
        if (response instanceof Response)
          return reply(await response.json(), response.status);
        throw error;
      }
      return reply(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Service unavailable. Retry when the local backend is running.";
      return reply({ error: message }, 503);
    }
  };
}
export function callback(app: App) {
  return async (request: Request) => {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const result = code
      ? await connection(app).auth.exchangeCodeForSession(code)
      : null;
    const path = app === "customer" ? "/account" : "/";
    const target = new URL(path, requestOrigin(request));
    if (!result || result.error)
      target.searchParams.set(
        "authError",
        "The sign-in link expired or was cancelled.",
      );
    else if (url.searchParams.has("reset"))
      target.searchParams.set("reset", "1");
    return NextResponse.redirect(target);
  };
}
