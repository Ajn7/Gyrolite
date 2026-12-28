import { test, expect } from "@playwright/test";
import { createHmac } from "node:crypto";
test("customer buys a frozen design and sees the admin shipment", async ({
  browser,
}) => {
  test.skip(
    process.env.GYROLITE_STACK_TEST !== "1",
    "Requires the disposable Supabase, S3 and worker stack",
  );
  const required = (name: string) => {
    const value = process.env[name];
    if (!value) throw Error("Set " + name + " for the local browser suite");
    return value;
  };
  const customer = await browser.newPage();
  const admin = await browser.newPage();
  try {
    await customer.goto("http://127.0.0.1:3000/account");
    await admin.goto("http://127.0.0.1:3001");
    for (const [page, role] of [
      [customer, "CUSTOMER"],
      [admin, "ADMIN"],
    ] as const) {
      await page
        .getByLabel("Email", { exact: true })
        .fill(required("TEST_" + role + "_EMAIL"));
      await page
        .getByLabel("Password", { exact: true })
        .fill(required("TEST_" + role + "_PASSWORD"));
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
    }
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const bits = Array.from(
      required("TEST_ADMIN_TOTP").toUpperCase().replace(/=|\s/g, ""),
    )
      .map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0"))
      .join("");
    const secret = Buffer.from(
      (bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)),
    );
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const digest = createHmac("sha1", secret).update(counter).digest();
    const code = String(
      (digest.readUInt32BE(digest[19] & 15) & 0x7fffffff) % 1000000,
    ).padStart(6, "0");
    await admin.getByLabel("Six-digit code").fill(code);
    await admin.getByRole("button", { name: "Verify", exact: true }).click();
    const id = "purchase-" + Date.now();
    await customer.evaluate((id) => {
      const side = (side: string) => ({
        side,
        fabricJson: {
          objects: [
            {
              type: "IText",
              text: side,
              id: side,
              layerKind: "text",
              fontFamily: "Geist",
              fontSize: 30,
              left: 180,
              top: 200,
              width: 90,
              height: 40,
            },
          ],
        },
      });
      const design = {
        schemaVersion: 2,
        id,
        name: id,
        productId: "classic-tee",
        shirtColor: "#1c1c1e",
        size: "M",
        sides: {
          front: side("front"),
          back: side("back"),
          leftSleeve: { side: "leftSleeve", fabricJson: null },
          rightSleeve: { side: "rightSleeve", fabricJson: null },
        },
        preview: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(
        "tshirt-designer:projects:v1",
        JSON.stringify({ [id]: design }),
      );
    }, id);
    await customer.reload();
    await customer.getByLabel("Design from this browser").selectOption(id);
    await customer
      .getByRole("button", { name: "Copy design to account and add to cart" })
      .click();
    await customer
      .locator('textarea[name="address"]:visible')
      .fill("Local test address, Studio 24");
    await customer.getByRole("button", { name: "Review total" }).click();
    await customer.getByRole("button", { name: "Place order" }).click();
    const pending = customer
      .locator("article")
      .filter({
        has: customer.getByRole("button", {
          name: "Simulate successful payment",
        }),
      })
      .first();
    const reference = await pending.getByRole("heading").innerText();
    await pending
      .getByRole("button", { name: "Simulate successful payment" })
      .click();
    const purchase = admin.locator("article").filter({ hasText: reference });
    await expect(purchase).toContainText("Confirmed", { timeout: 20000 });
    await expect(async () => {
      await purchase.getByRole("button", { name: "Available files" }).click();
      await expect(
        purchase.getByRole("button", { name: /front\.png/ }),
      ).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 90000 });
    await purchase.getByLabel("Courier").fill("Studio courier");
    await purchase.getByLabel("Tracking number").fill(id);
    await purchase
      .getByLabel("Tracking URL")
      .fill("https://example.com/tracking/" + id);
    await purchase.getByRole("button", { name: "Dispatch order" }).click();
    await expect(
      customer.locator("article").filter({ hasText: reference }),
    ).toContainText(id, { timeout: 18000 });
  } finally {
    await admin.close();
    await customer.close();
  }
});
