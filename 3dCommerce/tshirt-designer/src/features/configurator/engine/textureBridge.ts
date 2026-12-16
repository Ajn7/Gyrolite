import * as THREE from "three";
import type { ShirtSide } from "../types";

/**
 * The bridge between the 2D Fabric.js engine and the 3D Three.js scene.
 *
 * It owns one CanvasTexture per side, each backed by the corresponding Fabric
 * canvas' HTMLCanvasElement. The Fabric engine calls `markDirty(side)` after a
 * render; the texture is flagged for GPU upload and the R3F scene is asked to
 * redraw a single frame. No React state, no scene re-creation, no GLB reload.
 *
 * Kept out of the serializable Zustand store on purpose — these are live GPU
 * resources, not design data.
 */

type Listener = () => void;

class TextureBridge {
  private textures: Partial<Record<ShirtSide, THREE.CanvasTexture>> = {};
  private listeners = new Set<Listener>();
  /** R3F invalidate(), set once the Canvas mounts (for frameloop="demand"). */
  private invalidate: (() => void) | null = null;

  /** Called by the Fabric engine once a side's canvas element exists. */
  register(side: ShirtSide, canvas: HTMLCanvasElement) {
    // Dispose any prior texture for this side to avoid GPU leaks.
    this.textures[side]?.dispose();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    this.textures[side] = texture;
    this.emit();
    this.requestFrame();
  }

  unregister(side: ShirtSide) {
    this.textures[side]?.dispose();
    delete this.textures[side];
    this.emit();
  }

  getTexture(side: ShirtSide): THREE.CanvasTexture | null {
    return this.textures[side] ?? null;
  }

  /** Flag a side's texture for re-upload and request a redraw. */
  markDirty(side: ShirtSide) {
    const tex = this.textures[side];
    if (tex) {
      tex.needsUpdate = true;
      this.requestFrame();
    }
  }

  setInvalidate(fn: (() => void) | null) {
    this.invalidate = fn;
  }

  requestFrame() {
    this.invalidate?.();
  }

  /** Subscribe to texture registration changes (add/remove). */
  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  dispose() {
    Object.values(this.textures).forEach((t) => t?.dispose());
    this.textures = {};
    this.listeners.clear();
    this.invalidate = null;
  }
}

/** Module singleton shared by the Fabric engine and the Three scene. */
export const textureBridge = new TextureBridge();
