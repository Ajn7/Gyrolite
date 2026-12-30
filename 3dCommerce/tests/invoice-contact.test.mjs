import test from "node:test";
import assert from "node:assert/strict";
import { customerContact } from "../workers/artwork/render.mjs";

test("should_show_the_phone_when_a_phone_only_customer_has_no_email", () => {
  assert.equal(customerContact({ contact_email: null, contact_phone: "+919876543210" }), "+919876543210");
});

test("should_show_email_and_phone_when_both_are_known", () => {
  assert.equal(
    customerContact({ contact_email: "asha@example.com", contact_phone: "+919876543210" }),
    "asha@example.com / +919876543210",
  );
});

test("should_add_the_plus_when_the_phone_is_stored_as_bare_digits", () => {
  assert.equal(customerContact({ contact_email: null, contact_phone: "919876543210" }), "+919876543210");
});
