import test from "node:test";
import assert from "node:assert/strict";
import { freshDatabase } from "./support/database.mjs";

const SHOPPER = "00000000-0000-4000-8000-0000000000c1";

const text = (label) => ({
  fabricJson: {
    objects: [
      { type: "IText", fontFamily: "Geist", width: 140, height: 40, left: 200, top: 200, text: label },
    ],
  },
});
const design = (size) => ({
  id: "bag-tee",
  name: "Bag tee",
  productId: "classic-tee",
  size,
  shirtColor: "#1c1c1e",
  sides: { front: text("Front"), back: text("Back") },
});

async function shopper() {
  const database = await freshDatabase();
  await database.db.query(
    "insert into auth.users(id,phone,phone_confirmed_at) values($1,'919876543210',now())",
    [SHOPPER],
  );
  await database.actAs(SHOPPER);
  return database;
}

test("should_add_a_cart_line_with_the_quantity_when_a_design_is_added_to_the_bag", async () => {
  const { db, scalar } = await shopper();

  await db.query("select public.add_design_to_bag($1,3)", [design("L")]);

  assert.equal(await scalar("select sum(quantity)::int from public.cart_lines"), 3);
});

test("should_add_to_the_existing_line_up_to_ten_when_the_same_design_and_size_is_added_again", async () => {
  const { db, scalar } = await shopper();
  await db.query("select public.add_design_to_bag($1,6)", [design("L")]);

  await db.query("select public.add_design_to_bag($1,6)", [design("L")]);

  assert.deepEqual(
    (await db.query("select quantity from public.cart_lines")).rows,
    [{ quantity: 10 }],
  );
});

test("should_reject_the_request_when_the_quantity_is_below_one", async () => {
  const { db } = await shopper();
  await db.query("select public.add_design_to_bag($1,2)", [design("L")]);

  const adding = db.query("select public.add_design_to_bag($1,0)", [design("L")]);

  await assert.rejects(adding, /Invalid quantity/);
});
