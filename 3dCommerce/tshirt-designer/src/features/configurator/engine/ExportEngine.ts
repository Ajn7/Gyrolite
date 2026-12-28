import { sceneCapture } from "./sceneCapture";
import type { CameraView } from "../types";

import { useDesignerStore } from "../store/designerStore";

/**
 * Produces clean customer-facing preview images from the 3D scene.
 *
 * These are previews only — distinct from the editable project data and from
 * future production print files. No editor handles or print guides appear here
 * because they live on the DOM/CSS layer, not in the rendered scene.
 */
export class ExportEngine {
  constructor(
    private setCameraView: (view: CameraView) => void,
  ) {}

  /** Rotate to a view, let the camera settle, then capture. */
  private async captureView(view: CameraView): Promise<string | null> {
    this.setCameraView(view);
    if (!await sceneCapture.waitForFrame(useDesignerStore.getState().cameraNonce)) return null;
    return sceneCapture.capture();
  }

  async exportFront(): Promise<string | null> {
    return this.captureView("front");
  }

  async exportBack(): Promise<string | null> {
    return this.captureView("back");
  }

  /** Front + back previews in one pass. */
  async exportBoth(): Promise<{ front: string | null; back: string | null }> {
    const front = await this.captureView("front");
    const back = await this.captureView("back");
    this.setCameraView("front");
    return { front, back };
  }
}

/** Trigger a browser download of a data-URL image. */
export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
