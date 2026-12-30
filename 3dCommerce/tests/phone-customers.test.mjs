import test from "node:test";
import assert from "node:assert/strict";
import { freshDatabase } from "./support/database.mjs";

const PHONE_USER = "00000000-0000-4000-8000-0000000000a1";
const REQUEST = "00000000-0000-4000-8000-0000000000b1";

const text = (label) => ({
  fabricJson: {
    objects: [
      { type: "IText", fontFamily: "Geist", width: 140, height: 40, left: 200, top: 200, text: label },
    ],
  },
});
const DESIGN = {
  id: "phone-tee",
  name: "Phone tee",
  productId: "classic-tee",
  size: "M",
  shirtColor: "#1c1c1e",
  sides: { front: text("Front"), back: text("Back") },
};

async function phoneCustomer() {
  const database = await freshDatabase();
  await database.db.query(
    "insert into auth.users(id,phone,phone_confirmed_at) values($1,'919876543210',now())",
    [PHONE_USER],
  );
  return database;
}

test("should_treat_user_as_customer_when_only_the_phone_is_verified", async () => {
  const { db, actAs, scalar } = await freshDatabase();
  await db.query(
    "insert into auth.users(id,phone,phone_confirmed_at) values($1,'919876543210',now())",
    [PHONE_USER],
  );
  await actAs(PHONE_USER);

  const isCustomer = await scalar("select public.is_customer()");

  assert.equal(isCustomer, true);
});

test("should_store_the_phone_as_contact_when_a_phone_only_customer_orders", async () => {
  const { db, actAs, asSuperuser, scalar } = await phoneCustomer();
  await actAs(PHONE_USER);
  const revision = await scalar("select (public.save_design_revision($1,0)).id", [DESIGN]);
  await db.query("select public.change_cart(null,$1,1)", [revision]);
  const quote = await scalar("select public.checkout_quote('LOCAL','')");

  await db.query("select public.create_order_and_reserve_coupon($1,$2,$3)", [
    REQUEST,
    quote,
    "Asha K\nFlat 4B\nMG Road\nKochi, Kerala 682016\nMobile: +919876543210",
  ]);

  await asSuperuser();
  const contact = (await db.query("select contact_email, contact_phone from public.orders")).rows[0];
  assert.deepEqual(contact, { contact_email: null, contact_phone: "919876543210" });
});

test("should_let_an_anonymous_visitor_read_the_storefront_price", async () => {
  const { actAs, scalar } = await freshDatabase();
  await actAs(null);

  const price = await scalar("select public.storefront_price()");

  assert.deepEqual(price, { unitPrice: 50000, currency: "INR", shipping: 5000, taxBps: 1000 });
});
