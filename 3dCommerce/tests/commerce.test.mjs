import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("A.03-A.11 / B.02: versioned artwork, owner isolation, quote, replay, invoice and dispatch", async () => {
  const db = new PGlite();
  const first = "00000000-0000-4000-8000-000000000001";
  const second = "00000000-0000-4000-8000-000000000002";
  const admin = "00000000-0000-4000-8000-000000000003";
  const session = "00000000-0000-4000-8000-000000000004";
  const request = "00000000-0000-4000-8000-000000000005";
  const scalar = async (sql, params = []) =>
    Object.values((await db.query(sql, params)).rows[0])[0];
  const login = async (id, aal = "aal1") => {
    await db.exec("reset role; set role authenticated");
    await db.query("select set_config('request.jwt.claims',$1,false)", [
      JSON.stringify({
        sub: id,
        aal,
        iat: Math.ceil(Date.now() / 1000),
        session_id: session,
      }),
    ]);
  };
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
 create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz,email text default 'fixture@example.test',phone text,phone_confirmed_at timestamptz);
 create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz default now());
 create function auth.jwt() returns jsonb language sql stable as $$ select current_setting('request.jwt.claims',true)::jsonb $$;
 create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
 grant usage on schema auth to authenticated;`);
    const migrations = await readdir(
      new URL("../supabase/migrations/", import.meta.url),
    );
    for (const file of [
      ...migrations.sort().map((name) => "supabase/migrations/" + name),
      "supabase/seed.sql",
    ])
      await db.exec(
        await readFile(new URL("../" + file, import.meta.url), "utf8"),
      );
    for (const id of [first, second, admin])
      await db.query(
        "insert into auth.users(id,email_confirmed_at) values($1,now())",
        [id],
      );
    await db.query("insert into private.administrator(user_id) values($1)", [
      admin,
    ]);
    await db.query("insert into auth.sessions(id,user_id) values($1,$2)", [
      session,
      admin,
    ]);
    const design = {
      id: "sample",
      name: "Studio test",
      productId: "classic-tee",
      size: "M",
      shirtColor: "#1c1c1e",
      sides: {
        front: {
          fabricJson: {
            objects: [
              {
                type: "IText",
                fontFamily: "Geist",
                width: 140,
                height: 40,
                left: 200,
                top: 200,
                text: "Front mark",
              },
            ],
          },
        },
        back: {
          fabricJson: {
            objects: [
              {
                type: "IText",
                fontFamily: "Geist",
                width: 140,
                height: 40,
                left: 200,
                top: 200,
                text: "Back mark",
              },
            ],
          },
        },
      },
    };
    await login(first);
    const revision = await scalar(
      "select (public.save_design_revision($1,0)).id",
      [design],
    );
    await assert.rejects(
      db.query("select public.save_design_revision($1,0)", [design]),
      /Stale revision/,
    );
    await db.query("select public.change_cart(null,$1,2)", [revision]);
    const cartLine = await scalar("select id from public.cart_lines");
    const copy = await scalar("select public.replace_cart_revision($1,$2,$3)", [
      cartLine,
      revision,
      { ...design, name: "Cart-only edit" },
    ]);
    assert.notEqual(copy, revision);
    assert.equal(
      await scalar("select quantity from public.cart_lines where id=$1", [
        cartLine,
      ]),
      2,
    );
    assert.equal(
      await scalar(
        "select document->>'name' from public.revisions where id=$1",
        [revision],
      ),
      "Studio test",
    );
    await assert.rejects(
      db.query("select public.replace_cart_revision($1,$2,$3)", [
        cartLine,
        revision,
        design,
      ]),
      /Cart line changed/,
    );
    const quote = await scalar(
      "select public.checkout_quote('LOCAL','studio10')",
    );
    assert.deepEqual(
      [quote.subtotal, quote.discount, quote.tax, quote.total],
      [100000, 7500, 9250, 106750],
    );
    assert.equal(
      Object.values(quote.allocations).reduce((a, b) => a + b, 0),
      quote.discount,
    );
    await assert.rejects(
      db.query("select public.create_order_and_reserve_coupon($1,$2,$3)", [
        request,
        { ...quote, total: 1 },
        "Fixture delivery address",
      ]),
      /Quote expired|Cart changed/,
    );
    const order = await scalar(
      "select public.create_order_and_reserve_coupon($1,$2,$3)",
      [request, quote, "Fixture delivery address"],
    );
    assert.equal(
      await scalar("select public.create_order_and_reserve_coupon($1,$2,$3)", [
        request,
        quote,
        "Fixture delivery address",
      ]),
      order,
    );
    await login(second);
    assert.equal(await scalar("select count(*)::int from public.orders"), 0);
    assert.equal(await scalar("select count(*)::int from public.revisions"), 0);
    await assert.rejects(
      db.query("select public.change_cart(null,$1,1)", [revision]),
    );
    await assert.rejects(
      db.query(
        "select public.apply_verified_payment($1,'event','capture',106750,'INR')",
        [order],
      ),
      /permission denied/,
    );
    await db.exec("reset role; set role service_role");
    await db.query("select public.fixture_decline($1)", [order]);
    await assert.rejects(
      db.query(
        "select public.apply_verified_payment($1,'wrong','capture',1,'INR')",
        [order],
      ),
      /Payment mismatch/,
    );
    for (let i = 0; i < 2; i++)
      await db.query(
        "select public.apply_verified_payment($1,'event','capture',106750,'INR')",
        [order],
      );
    await login(admin);
    assert.equal(await scalar("select public.is_customer()"), false);
    // MFA/aal2 step-up removed: a plain aal1 admin session already sees orders.
    assert.equal(await scalar("select count(*)::int from public.orders"), 1);
    assert.equal(await scalar("select status from public.orders"), "Confirmed");
    assert.equal(
      await scalar("select count(*)::int from public.payment_attempts"),
      2,
    );
    const summary = await scalar("select public.admin_overview()");
    assert.equal(summary.failedAttempts, 1);
    assert.equal(summary.paid, 1);
    assert.equal(
      await scalar(
        "select count(*)::int from public.report_rows('sales',current_date-1,current_date+1,0)",
      ),
      1,
    );
    await db.query(
      "select public.manage_coupon('FIXED',0,10000,0,20,now()-interval '1 day',now()+interval '1 day',true,1500,1)",
    );
    await assert.rejects(
      db.query(
        "select public.dispatch_order($1,2,'Carrier','TEST','https://example.com/track')",
        [order],
      ),
      /Artwork/,
    );
    await db.exec(
      "reset role; update private.jobs set state='done' where kind='artwork'",
    );
    await login(admin, "aal2");
    await db.query(
      "select public.dispatch_order($1,2,'Carrier','TEST','https://example.com/track')",
      [order],
    );
    await login(first);
    assert.equal(await scalar("select tracking from public.orders"), "TEST");
    assert.equal(
      await scalar("select count(*)::int from public.cart_lines"),
      0,
    );
    assert.equal(
      await scalar("select count(*)::int from public.order_history"),
      3,
    );
    await db.exec(
      "reset role; update private.administrator set valid_after=now()+interval '1 minute'",
    );
    await login(admin, "aal2");
    assert.equal(await scalar("select public.is_gyrolite_admin()"), false);
  } finally {
    await db.close();
  }
});
