import { test, expect } from "@playwright/test";

// Bag → mobile OTP login → address → coupon-free quote → payment → tracking.
// Uses the local test OTP from supabase/config.toml ([auth.sms.test_otp]) and
// fixture payments (GYROLITE_LOCAL_FIXTURES=true), so no SMS or Razorpay keys.
test("shopper signs in with mobile OTP and places an order from the bag", async ({ page }) => {
  test.skip(
    process.env.GYROLITE_STACK_TEST !== "1",
    "Requires the disposable Supabase, S3 and worker stack",
  );
  const id = "otp-flow-" + Date.now();
  await page.goto("http://127.0.0.1:3000/");
  await page.evaluate((id) => {
    const side = (side: string) => ({
      side,
      fabricJson: {
        objects: [
          { type: "IText", text: side, id: side, layerKind: "text", fontFamily: "Geist",
            fontSize: 30, left: 180, top: 200, width: 90, height: 40 },
        ],
      },
    });
    const now = new Date().toISOString();
    const design = {
      schemaVersion: 2, id, name: "OTP tee", productId: "classic-tee", shirtColor: "#1c1c1e", size: "M",
      sides: {
        front: side("front"), back: side("back"),
        leftSleeve: { side: "leftSleeve", fabricJson: null },
        rightSleeve: { side: "rightSleeve", fabricJson: null },
      },
      preview: null, createdAt: now, updatedAt: now,
    };
    localStorage.setItem("tshirt-designer:projects:v1", JSON.stringify({ [id]: design }));
    localStorage.setItem(
      "gyrolite:bag:v1",
      JSON.stringify([{ designId: id, name: "OTP tee", size: "L", color: "#1c1c1e", qty: 2 }]),
    );
  }, id);

  await page.goto("http://127.0.0.1:3000/bag");
  await expect(page.getByRole("link", { name: "Bag, 2 items" })).toBeVisible();
  await page.getByRole("button", { name: "Place order" }).click();

  await page.getByLabel("Mobile number").fill("9876543210");
  await page.getByRole("button", { name: "Get OTP" }).click();
  await page.getByLabel("Enter OTP").fill("123456");
  await page.getByRole("button", { name: "Verify" }).click();
  const name = page.getByLabel("Your name");
  if (await name.isVisible({ timeout: 3000 }).catch(() => false)) {
    await name.fill("Asha K");
    await page.getByRole("button", { name: "Continue" }).click();
  }

  await expect(page.getByRole("heading", { name: "Delivery address" })).toBeVisible({ timeout: 30000 });
  const add = page.getByRole("button", { name: "Add a new address" });
  if (await add.isVisible().catch(() => false)) await add.click();
  if (await page.getByLabel("Full name").isVisible().catch(() => false)) {
    await page.getByLabel("Full name").fill("Asha K");
    await page.locator("#address-mobile").fill("9876543210");
    await page.getByLabel("Pincode").fill("682016");
    await page.getByLabel("Flat, house no., building").fill("Flat 4B, Sea View");
    await page.getByLabel("Area, street, sector").fill("MG Road");
    await page.getByLabel("City").fill("Kochi");
    await page.getByLabel("State").selectOption("Kerala");
    await page.getByRole("button", { name: "Save address" }).click();
  }

  await expect(page.getByTestId("total")).toBeVisible();
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();

  await expect(page.getByRole("heading", { name: "Order placed" })).toBeVisible({ timeout: 30000 });
  await page.getByRole("link", { name: "Track order" }).click();
  await expect(page.getByRole("list", { name: "Order progress" })).toBeVisible();
});
