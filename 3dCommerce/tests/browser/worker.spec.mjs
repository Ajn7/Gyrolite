import { test, expect } from "@playwright/test";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { artwork, invoice } from "../../workers/artwork/render.mjs";

test("render frozen front and back artwork and open its invoice PDF", async () => {
  const side = (text, fill) => ({
    fabricJson: {
      objects: [
        {
          type: "IText",
          fontFamily: text==="Front"?"Inter":"Geist",
          text,
          fill,
          fontSize: 32,
          angle: 12,
          left: 220,
          top: 210,
        },
      ],
    },
  });
  const doc = {
    name: "Renderer sample",
    size: "M",
    shirtColor: "#3f3f46",
    sides: { front: side("Front", "#ff0000"), back: side("Back", "#0000ff") },
  };
  const order = {
    id: "fixture-order",
    invoice_number: 42,
    created_at: "2026-12-26T12:00:00Z",
    address: "Test delivery address",
    billing_address: "Test billing address",
    contact_email: "sample@example.test",
    lines: [{ line: "line1", revision: "frozen1", qty: 1 }],
    totals: {
      currency: "INR",
      subtotal: 50000,
      discount: 0,
      tax: 5000,
      shipping: 5000,
      total: 60000,
    },
  };
  const files = new Map();
  const deps = {
    pool: {
      query: async (_sql, [id]) => {
        expect(id).toBe("frozen1");
        return { rows: [{ document: structuredClone(doc) }] };
      },
    },
    publish: async (_order, _kind, label, bytes) =>
      files.set(label, Buffer.from(bytes)),
    channel:
      process.env.PLAYWRIGHT_CHANNEL ||
      (process.platform === "win32" ? "msedge" : undefined),
  };
  await invoice(order, deps);
  await artwork(order, deps);
  expect(
    (await PDFDocument.load(files.get("invoice.pdf"))).getPageCount(),
  ).toBe(1);
  for (const [face, channel] of [
    ["front", 0],
    ["back", 2],
  ]) {
    const image = sharp(files.get("line1-" + face + ".png"));
    const m = await image.metadata();
    expect(m.width).toBeGreaterThan(1165);
    expect(m.height).toBe(1536);
    expect(m.hasAlpha).toBe(true);
    const stats = await image.stats();
    expect(stats.channels[channel].max).toBe(255);
    expect(stats.channels[3].min).toBe(0);
    expect(stats.channels[3].max).toBe(255);
  }
});
