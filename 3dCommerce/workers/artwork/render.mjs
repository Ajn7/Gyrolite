import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { PDFDocument, StandardFonts } from "pdf-lib";
import sharp from "sharp";
import { chromium } from "@playwright/test";
import { GetObjectCommand } from "@aws-sdk/client-s3";
const require = createRequire(
  new URL("../../tshirt-designer/package.json", import.meta.url),
);
const fabric = await readFile(
  require
    .resolve("fabric")
    .replace(/index\.min\.js$|index\.js$/, "index.min.js"),
  "utf8",
);
/** Invoice contact line: phone-only customers have no email. */
export function customerContact(order) {
  const phone = order.contact_phone?.replace(/^(\d)/, "+$1");
  return [order.contact_email, phone].filter(Boolean).join(" / ");
}
export async function invoice(order, { pool, publish }) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  let page = pdf.addPage();
  let y = 780;
  const line = (text) => {
    for (const part of String(text)
      .replace(/[^\x20-\x7e]/g, " ")
      .match(/.{1,83}/g) ?? []) {
      if (y < 50) {
        page = pdf.addPage();
        y = 780;
      }
      page.drawText(part, { x: 42, y, font, size: 11 });
      y -= 19;
    }
  };
  line("Gyrolite | Local test invoice #" + order.invoice_number);
  line("Order " + order.id);
  line(new Date(order.created_at).toISOString());
  line("Customer " + customerContact(order));
  line("Ship to " + order.address);
  line("Bill to " + order.billing_address);
  for (const item of order.lines) {
    const {
      rows: [r],
    } = await pool.query("select document from public.revisions where id=$1", [
      item.revision,
    ]);
    line(
      item.qty +
        " x " +
        r.document.name +
        " | " +
        r.document.size +
        " | " +
        r.document.shirtColor,
    );
  }
  for (const name of ["subtotal", "discount", "tax", "shipping", "total"])
    line(
      name +
        "  " +
        order.totals.currency +
        " " +
        (order.totals[name] / 100).toFixed(2),
    );
  await publish(
    order,
    "invoice",
    "invoice.pdf",
    await pdf.save(),
    "application/pdf",
  );
}
const printFonts=JSON.parse(await readFile(new URL("../../packages/contracts/print-fonts.json",import.meta.url),"utf8"));
async function loadPrintFont(page,layer,loaded){
 const family=layer.fontFamily;
 const weight=String(layer.fontWeight==="bold"?700:layer.fontWeight==="normal"||!layer.fontWeight?400:layer.fontWeight);
 const style=layer.fontStyle||"normal";
 const key=[family,weight,style].join("/");
 if(loaded.has(key))return;
 const face=printFonts.find(f=>f.family===family&&f.weight===weight&&f.style===style);
 const geist=family==="Geist"&&style==="normal";
 if(!face&&!geist)throw Error("Print font or weight unavailable");
 const file=geist?new URL("../../tshirt-designer/src/app/fonts/GeistVF.woff",import.meta.url):require.resolve(face.file);
 const bytes=(await readFile(file)).toString("base64");
 await page.evaluate(async({family,weight,style,bytes})=>{
  const face=new FontFace(family,"url(data:application/octet-stream;base64,"+bytes+")",{weight,style});
  document.fonts.add(await face.load());
 },{family,weight,style,bytes});
 loaded.add(key);
}
export async function artwork(order, { pool, publish, s3, Bucket, channel }) {
  const browser = await chromium.launch({ channel, headless: true });
  try {
    const page = await browser.newPage();
    await page.route("**/*", (route) => route.abort());
    await page.addScriptTag({ content: fabric });
    const loaded=new Set();
    for (const item of order.lines) {
      const {
        rows: [r],
      } = await pool.query(
        "select document from public.revisions where id=$1",
        [item.revision],
      );
      for (const face of ["front", "back"]) {
        const objects = r.document.sides[face].fabricJson?.objects ?? [];
        if (!objects.some((o) => o.visible !== false)) continue;
        if (objects.length > 100) throw Error("Layer limit exceeded");
        for (const o of objects) {
          if (
            !["i-text", "itext", "text", "textbox", "image"].includes(
              String(o.type).toLowerCase(),
            ) ||
            o.clipPath ||
            o.filters?.length ||
            o.shadow ||
            o.path ||
            (o.fill && typeof o.fill !== "string")
          )
            throw Error("Unsupported fixture layer");
          if(String(o.type).toLowerCase()!=="image")await loadPrintFont(page,o,loaded);
          if (String(o.type).toLowerCase() === "image") {
            const {
              rows: [asset],
            } = await pool.query(
              "select validated_key,width,height from private.uploads where id=$1 and owner=$2 and state='validated'",
              [o.assetId, order.owner],
            );
            if (!asset) throw Error("Verified original required");
            const source = await s3.send(
              new GetObjectCommand({ Bucket, Key: asset.validated_key }),
            );
            const buffer = Buffer.from(
              await source.Body.transformToByteArray(),
            );
            // Preserve the editor derivative's placed dimensions when restoring full-resolution bytes.
            const oldWidth = o.width,
              oldHeight = o.height;
            o.scaleX = ((o.scaleX ?? 1) * oldWidth) / asset.width;
            o.scaleY = ((o.scaleY ?? 1) * oldHeight) / asset.height;
            o.width = asset.width;
            o.height = asset.height;
            const safe = await sharp(buffer, { limitInputPixels: 32000000 })
              .rotate()
              .png()
              .toBuffer();
            o.src = "data:image/png;base64," + safe.toString("base64");
          }
        }
        const png = await page.evaluate(async (objects) => {
          const canvas = new window.fabric.StaticCanvas(null, {
            width: 768,
            height: 960,
          });
          try {
            await canvas.loadFromJSON({ objects });
            canvas.renderAll();
            for (const o of canvas.getObjects()) {
              if (o.visible === false) continue;
              const b = o.getBoundingRect();
              if (
                b.left < 92.15 ||
                b.top < 95.99 ||
                b.left + b.width > 675.85 ||
                b.top + b.height > 864.01
              )
                throw Error("Artwork extends outside print area");
            }
            return canvas
              .toDataURL({
                format: "png",
                left: 92.16,
                top: 96,
                width: 583.68,
                height: 768,
                multiplier: 2,
              })
              .split(",")[1];
          } finally {
            await canvas.dispose();
          }
        }, objects);
        await publish(
          order,
          "artwork",
          item.line + "-" + face + ".png",
          Buffer.from(png, "base64"),
          "image/png",
        );
      }
    }
  } finally {
    await browser.close();
  }
}
