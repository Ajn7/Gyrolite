import type { ProductConfig, ShirtColorOption } from "../types";

/** Curated fabric colour palette shared across products. */
export const DEFAULT_COLORS: ShirtColorOption[] = [
  { name: "White", hex: "#f4f4f5" },
  { name: "Black", hex: "#1c1c1e" },
  { name: "Charcoal", hex: "#3f3f46" },
  { name: "Navy", hex: "#1e2a4a" },
  { name: "Royal Blue", hex: "#2f4bd6" },
  { name: "Red", hex: "#c0392b" },
  { name: "Forest Green", hex: "#1f5e3a" },
  { name: "Beige", hex: "#d9cbb2" },
];

/**
 * The classic unisex tee. Decal placements are tuned for the bundled
 * shirt.glb whose mesh faces +Z. Values are model units after `model.scale`.
 */
export const CLASSIC_TEE: ProductConfig = {
  id: "classic-tee",
  name: "Classic Unisex Tee",
  slug: "classic-tee",
  modelUrl: "/models/shirt.glb",
  thumbnail: "/models/shirt.glb",
  defaultColor: "#f4f4f5",
  availableColors: DEFAULT_COLORS,
  printableAreas: [
    { side: "front", x: 0.12, y: 0.1, width: 0.76, height: 0.8 },
    { side: "back", x: 0.12, y: 0.1, width: 0.76, height: 0.8 },
  ],
  decals: [
    {
      side: "front",
      position: [0, 0.06, 0.1],
      rotation: [0, 0, 0],
      scale: [0.26, 0.34, 0.12],
    },
    {
      side: "back",
      position: [0, 0.06, -0.09],
      rotation: [0, Math.PI, 0],
      scale: [0.26, 0.34, 0.12],
    },
  ],
  cameraPresets: [
    { view: "front", position: [0, -0.02, 1.3], target: [0, -0.02, 0] },
    { view: "back", position: [0, -0.02, -1.3], target: [0, -0.02, 0] },
    { view: "left", position: [-1.3, -0.02, 0.02], target: [0, -0.02, 0] },
    { view: "right", position: [1.3, -0.02, 0.02], target: [0, -0.02, 0] },
  ],
  model: {
    scale: 1,
    position: [0, 0, 0],
    roughness: 0.8,
    metalness: 0.05,
  },
};

export const PRODUCTS: ProductConfig[] = [CLASSIC_TEE];

export function getProduct(id: string): ProductConfig {
  return PRODUCTS.find((p) => p.id === id) ?? CLASSIC_TEE;
}
