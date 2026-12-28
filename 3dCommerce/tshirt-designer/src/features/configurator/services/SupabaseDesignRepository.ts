import { prepareOrder } from "./prepareOrder";
import { call } from "@gyrolite/contracts/Commerce";
import type { DesignProject } from "../types";

export class SupabaseDesignRepository {
  async load(id: string): Promise<DesignProject> {
    const row = await call("revision", { id });
    const project: DesignProject = {
      ...row.document,
      revision: { id: row.id, version: row.version },
    };
    for (const face of ["front", "back"] as const) {
      for (const layer of project.sides[face].fabricJson?.objects ?? []) {
        if (!layer.assetId) continue;
        const { url } = await call("read-original", { asset: layer.assetId });
        const response = await fetch(url, { credentials: "omit" });
        if (!response.ok)
          throw Error("The original artwork could not be retrieved.");
        const image = await createImageBitmap(await response.blob());
        try {
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(Number(layer.width));
          canvas.height = Math.round(Number(layer.height));
          canvas
            .getContext("2d")!
            .drawImage(image, 0, 0, canvas.width, canvas.height);
          layer.src = canvas.toDataURL("image/png");
        } finally {
          image.close();
        }
      }
    }
    return project;
  }
  async save(project: DesignProject): Promise<DesignProject> {
    const { revision, ...design } = await prepareOrder(project);
    const { result } = await call("save-revision", {
      design,
      version: revision?.version ?? 0,
    });
    return {
      ...result.document,
      revision: { id: result.id, version: result.version },
    };
  }
}
export const cloudDesigns = new SupabaseDesignRepository();
