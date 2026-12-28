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

  private settled = -1;
  markSettled(nonce: number) { this.settled = nonce; }
  async waitForFrame(nonce: number) {
    if (!this.api) return false;
    const deadline = performance.now() + 3500;
    while (this.settled !== nonce && performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    return this.settled === nonce;
  }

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
