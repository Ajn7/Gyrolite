import { test, expect } from "@playwright/test";
const archive = "tshirt-designer:projects:v1";
test("reopen and save both faces of a legacy shirt", async ({ page }) => {
  const layer = (text: string) => ({
    type: "IText",
    text,
    id: text,
    layerKind: "text",
    name: text,
    fontFamily: "Arial",
    fontSize: 32,
    left: 170,
    top: 210,
    angle: 15,
    fill: "#222222",
  });
  const side = (name: string) => ({
    side: name,
    fabricJson: { objects: [layer(name)] },
  });
  const draft = {
    schemaVersion: 1,
    id: "legacy",
    name: "Two-sided tee",
    productId: "classic-tee",
    shirtColor: "#1e2a4a",
    sides: {
      front: side("front"),
      back: side("back"),
      leftSleeve: side("leftSleeve"),
      rightSleeve: side("rightSleeve"),
    },
    preview: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await page.goto("/designs");
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [archive, JSON.stringify({ legacy: draft })],
  );
  await page.goto("/configurator?id=legacy");
  await expect(page.getByLabel("Design name")).toHaveValue(draft.name);
  const save = page.getByRole("button", { name: "Save design" });
  await expect(save).toBeEnabled({ timeout: 60000 });
  await page
    .getByRole("combobox", { name: "Size", exact: true })
    .selectOption("M");
  await save.click();
  await expect
    .poll(() =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).legacy.size,
        archive,
      ),
    )
    .toBe("M");
  const result = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).legacy,
    archive,
  );
  expect(result.shirtColor).toBe(draft.shirtColor);
  for (const face of ["front", "back", "leftSleeve", "rightSleeve"])
    expect(result.sides[face].fabricJson.objects[0]).toMatchObject({
      text: face,
      angle: 15,
    });
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "Size", exact: true }),
  ).toHaveValue("M",{timeout:45000});
});
test("unreadable local storage stays intact on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/designs");
  await page.evaluate(
    (key) => localStorage.setItem(key, "unreadable original"),
    archive,
  );
  await page.reload();
  await expect(
    page.getByRole("alert").filter({ hasText: "archive" }),
  ).toContainText("archive");
  expect(await page.evaluate((key) => localStorage.getItem(key), archive)).toBe(
    "unreadable original",
  );
});

test("recover a size change without overwriting the saved design", async ({
  page,
}) => {
  await page.goto("/configurator");
  await expect(page.getByRole("button", { name: "Save design" })).toBeEnabled({
    timeout: 60000,
  });
  await page.getByLabel("Design name").fill("Recovery fixture");
  await page
    .getByRole("combobox", { name: "Size", exact: true })
    .selectOption("L");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem("tshirt-designer:recovery:new") || "null",
          )?.size,
      ),
    )
    .toBe("L");
  await page.reload();
  await page.getByRole("button", { name: "Resume edits" }).click();
  await expect(page.getByLabel("Design name")).toHaveValue("Recovery fixture");
  await expect(
    page.getByRole("combobox", { name: "Size", exact: true }),
  ).toHaveValue("L");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), archive),
  ).toBeNull();
});
