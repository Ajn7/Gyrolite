/**
 * Core domain types for the T-shirt design engine.
 *
 * These types are storage-agnostic and serializable so a DesignProject can be
 * persisted to localStorage today and Supabase later without any change here.
 */

import type { FitProfile } from "../geometry/reshapeGarment";

/** Sides of a garment that can carry an independent design. */
export type ShirtSide = "front" | "back" | "leftSleeve" | "rightSleeve";

/** Sides enabled for editing in Phase 1. */
export const ACTIVE_SIDES: ShirtSide[] = ["front", "back"];

/** Named camera viewpoints the viewer can animate to. */
export type CameraView = "front" | "back" | "left" | "right";

/** Left toolbar tools. */
export type ToolId =
  | "product"
  | "color"
  | "upload"
  | "text"
  | "layers";

/** A single curated shirt colour. */
export interface ShirtColorOption {
  name: string;
  /** Hex colour applied to the fabric material. */
  hex: string;
}

/** A rectangular safe print region, expressed in normalized (0..1) texture space. */
export interface PrintableArea {
  side: ShirtSide;
  /** normalized x,y of the top-left of the safe zone within the design canvas */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** How a side's texture is projected onto the 3D mesh (decal placement). */
export interface DecalPlacement {
  side: ShirtSide;
  /** world-space position of the decal centre, model units */
  position: [number, number, number];
  /** euler rotation of the decal, radians */
  rotation: [number, number, number];
  /** decal box scale [width, height, depth], model units */
  scale: [number, number, number];
}

/** A camera preset used by the viewer's view controls. */
export interface CameraPreset {
  view: CameraView;
  position: [number, number, number];
  target: [number, number, number];
}

/**
 * A configurable product. The design engine is driven entirely by this config
 * so new garments can be added without touching the editor.
 */
export interface ProductConfig {
  id: string;
  name: string;
  slug: string;
  /** URL of the GLB/glTF model, served from /public. */
  modelUrl: string;
  thumbnail: string;
  defaultColor: string;
  availableColors: ShirtColorOption[];
  printableAreas: PrintableArea[];
  decals: DecalPlacement[];
  cameraPresets: CameraPreset[];
  /** Model-level tuning so a single viewer works across differing GLBs. */
  model: {
    scale: number;
    position: [number, number, number];
    /** roughness/metalness for the fabric material */
    roughness: number;
    metalness: number;
  };
  /** Optional reshape applied to the mesh at load time (e.g. oversized cut). */
  fit?: FitProfile;
}

/** The editable state of one side, stored as serialized Fabric.js JSON. */
export interface DesignSide {
  side: ShirtSide;
  /** Fabric.js canvas serialization (objects, layers). null = empty. */
  fabricJson: FabricJson | null;
}

/** Minimal shape of a serialized Fabric canvas we persist. */
export interface FabricJson {
  version?: string;
  objects: FabricObjectJson[];
  [key: string]: unknown;
}

export interface FabricObjectJson {
  type?: string;
  /** our stable id, stored on the fabric object */
  id?: string;
  name?: string;
  layerKind?: "image" | "text";
  visible?: boolean;
  lockMovementX?: boolean;
  lockMovementY?: boolean;
  [key: string]: unknown;
}

export const SCHEMA_VERSION = 2 as const;

/** A complete, persistable design. Never store only a preview image. */
export interface DesignProject {
  id: string;
  name: string;
  productId: string;
  shirtColor: string;
  /** design data keyed by side */
  sides: Record<ShirtSide, DesignSide>;
  /** data-URL preview thumbnail (front) for the My Designs gallery */
  preview: string | null;
  revision?: { id:string; version:number };
  previewAssets?: Partial<Record<"front"|"back",string>>;
  backPreview?: string | null;
  size?: string | null;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
}

/** A lightweight, UI-facing description of a Fabric object for the layers panel. */
export interface LayerInfo {
  id: string;
  name: string;
  kind: "image" | "text";
  visible: boolean;
  locked: boolean;
  selected: boolean;
}
