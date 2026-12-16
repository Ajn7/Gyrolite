import type * as THREE from "three";

/**
 * Lets code outside the R3F tree (the Export engine) grab a clean render of the
 * current 3D view. A component inside the Canvas registers the render fn.
 */
interface CaptureApi {
  render: () => string;
}

class SceneCapture {
  private api: CaptureApi | null = null;

  register(api: CaptureApi) {
    this.api = api;
  }

  clear() {
    this.api = null;
  }

  /** Returns a PNG data-URL of the current view, or null if not ready. */
  capture(): string | null {
    return this.api ? this.api.render() : null;
  }
}

export const sceneCapture = new SceneCapture();
export type { THREE };
