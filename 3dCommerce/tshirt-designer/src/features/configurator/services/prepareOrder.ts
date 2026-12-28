import { call } from "@gyrolite/contracts/Commerce";
import { original } from "./originals";
import type { DesignProject } from "../types";

async function upload(file: Blob) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw Error(
      "Use a PNG, JPEG or WebP original for printed artwork. SVG remains available in local designs.",
    );
  const init = await call("start-upload", {
    mime: file.type,
    bytes: file.size,
  });
  const res = await fetch(init.url, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
    credentials: "omit",
  });
  if (!res.ok)
    throw Error("Upload expired or interrupted. Retry adding the design.");
  for (let attempt = 0; attempt < 45; attempt++) {
    const { state } = await call("finalize-upload", { id: init.id });
    if (state === "validated") return init.id as string;
    if (state === "rejected") break;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw Error(
    "Artwork could not be verified. Check the local worker and retry.",
  );
}
export async function prepareOrder(project: DesignProject) {
  const design = structuredClone(project);
  for (const face of ["front", "back"] as const) {
    for (const layer of design.sides[face].fabricJson?.objects ?? []) {
      if (String(layer.type).toLowerCase() !== "image") continue;
      if (!layer.assetId || layer.originalId) {
        const file =
          typeof layer.originalId === "string"
            ? await original(layer.originalId)
            : null;
        if (!file)
          throw Error(
            "Re-upload the original image in the " +
              face +
              " editor to verify its resolution. Your local draft is preserved.",
          );
        layer.assetId = await upload(file);
      }
      delete layer.originalId;
      delete layer.src;
    }
    const field = face === "front" ? "preview" : "backPreview";
    const preview = design[field];
    if (preview?.startsWith("data:image/")) {
      design.previewAssets = {
        ...design.previewAssets,
        [face]: await upload(await (await fetch(preview)).blob()),
      };
    }
    design[field] = null;
  }
  return design;
}
