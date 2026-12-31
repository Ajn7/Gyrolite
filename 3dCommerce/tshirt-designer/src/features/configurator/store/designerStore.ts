import { create } from "zustand";
import { nanoid } from "nanoid";
import { getProduct } from "../config/products";
import { fabricController } from "./controllerSingleton";
import {
  SCHEMA_VERSION,
  type CameraView,
  type DesignProject,
  type FabricJson,
  type LayerInfo,
  type ProductConfig,
  type ShirtSide,
  type ToolId,
} from "../types";

type Side2D = "front" | "back";

interface HistorySnapshot {
  sides: Record<Side2D, FabricJson | null>;
  shirtColor: string;
  size: string | null;
}

const HISTORY_LIMIT = 60;

interface DesignerState {
  // identity
  originalProject: DesignProject | null;
  canvasReady: boolean;
  projectId: string;
  projectName: string;

  // product + look
  product: ProductConfig;
  shirtColor: string;
  size: string | null;

  // editing context
  activeSide: Side2D;
  activeTool: ToolId;
  cameraView: CameraView;
  /** bumped to force the camera to re-animate to its preset (reset) */
  cameraNonce: number;
  selectedObjectId: string | null;
  /** bumped whenever the selected object's props change, to refresh panels */
  objectVersion: number;

  // panels
  layers: LayerInfo[];

  // history
  history: HistorySnapshot[];
  historyIndex: number;
  isRestoring: boolean;

  // status
  isDirty: boolean;
  isEditorOpen: boolean;
  /** True while the export engine is rotating the camera to capture previews. */
  isCapturing: boolean;

  // ---- actions ----
  initProject: (project?: DesignProject | null) => void;
  setActiveTool: (tool: ToolId) => void;
  setEditorOpen: (open: boolean) => void;
  setCapturing: (value: boolean) => void;
  setActiveSide: (side: Side2D) => void;
  setCameraView: (view: CameraView) => void;
  resetCamera: () => void;
  setShirtColor: (hex: string) => void;

  refreshLayers: () => void;
  setSelectedObjectId: (id: string | null) => void;
  bumpObject: () => void;

  addImage: (dataUrl: string, name?: string, originalId?: string) => Promise<void>;
  addText: (text?: string) => void;
  updateObject: (props: Record<string, unknown>, checkpoint?: boolean) => void;
  deleteSelected: () => void;
  duplicateSelected: () => Promise<void>;

  toggleLayerVisibility: (id: string) => void;
  toggleLayerLock: (id: string) => void;
  renameLayer: (id: string, name: string) => void;
  selectLayer: (id: string) => void;
  reorderLayer: (id: string, toIndex: number) => void;

  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  clearActiveSide: () => void;
  resetDesign: () => void;

  toProject: (preview?: string | null) => DesignProject;
}

const initialProduct = getProduct("classic-tee");

export const useDesignerStore = create<DesignerState>((set, get) => ({
  projectId: nanoid(10),
  projectName: "Untitled design",
  originalProject: null, canvasReady: false, size: null,
  product: initialProduct,
  shirtColor: initialProduct.defaultColor,
  activeSide: "front",
  activeTool: "product",
  cameraView: "front",
  cameraNonce: 0,
  selectedObjectId: null,
  objectVersion: 0,
  layers: [],
  history: [],
  historyIndex: -1,
  isRestoring: false,
  isDirty: false,
  isEditorOpen: false,
  isCapturing: false,

  initProject: (project) => {
    const product = getProduct(project?.productId ?? "classic-tee");
    fabricController.setPrintableAreas(product.printableAreas);
    set({
      originalProject: project ?? null, size: project?.size ?? null, canvasReady: false, isRestoring: false,
      projectId: project?.id ?? nanoid(10),
      projectName: project?.name ?? "Untitled design",
      product,
      shirtColor: project?.shirtColor ?? product.defaultColor,
      activeSide: "front",
      activeTool: "product",
      cameraView: "front",
      selectedObjectId: null,
      layers: [],
      history: [],
      historyIndex: -1,
      isDirty: false,
    });
  },

  setActiveTool: (tool) =>
    set({ activeTool: tool, isEditorOpen: tool !== "product" }),

  setEditorOpen: (open) => set({ isEditorOpen: open }),

  setCapturing: (value) => set({ isCapturing: value }),

  setActiveSide: (side) => {
    fabricController.setActiveSide(side);
    set((s) => ({
      activeSide: side,
      cameraView: side,
      cameraNonce: s.cameraNonce + 1,
      selectedObjectId: null,
    }));
    get().refreshLayers();
  },

  setCameraView: (view) =>
    set((s) => ({ cameraView: view, cameraNonce: s.cameraNonce + 1 })),

  resetCamera: () => set((s) => ({ cameraNonce: s.cameraNonce + 1 })),

  setShirtColor: (hex) => {
    set({ shirtColor: hex, isDirty: true });
    get().pushHistory();
  },

  refreshLayers: () => set({ layers: fabricController.getLayers() }),

  setSelectedObjectId: (id) =>
    set((s) => ({ selectedObjectId: id, objectVersion: s.objectVersion + 1 })),

  bumpObject: () => set((s) => ({ objectVersion: s.objectVersion + 1 })),

  addImage: async (dataUrl, name, originalId) => {
    await fabricController.addImage(dataUrl, name, originalId);
    set({ isDirty: true });
  },

  addText: (text) => {
    fabricController.addText(text);
    set({ isDirty: true, activeTool: "text", isEditorOpen: true });
  },

  updateObject: (props, checkpoint = true) => {
    fabricController.updateActiveObject(props, checkpoint);
    set((s) => ({ isDirty: true, objectVersion: s.objectVersion + 1 }));
  },

  deleteSelected: () => {
    fabricController.deleteSelected();
    set({ isDirty: true, selectedObjectId: null });
  },

  duplicateSelected: async () => {
    await fabricController.duplicateSelected();
    set({ isDirty: true });
  },

  toggleLayerVisibility: (id) => {
    const layer = get().layers.find((l) => l.id === id);
    fabricController.setVisibility(id, !(layer?.visible ?? true));
    set({ isDirty: true });
  },

  toggleLayerLock: (id) => {
    const layer = get().layers.find((l) => l.id === id);
    fabricController.setLocked(id, !(layer?.locked ?? false));
    set({ isDirty: true });
  },

  renameLayer: (id, name) => {
    fabricController.rename(id, name);
    set({ isDirty: true });
  },

  selectLayer: (id) => {
    fabricController.selectById(id);
    get().setSelectedObjectId(id);
  },

  reorderLayer: (id, toIndex) => {
    fabricController.moveLayerToIndex(id, toIndex);
    set({ isDirty: true });
  },

  pushHistory: () => {
    if (get().isRestoring) return;
    const snapshot: HistorySnapshot = {
      sides: fabricController.captureState(),
      shirtColor: get().shirtColor, size: get().size,
    };
    set((s) => {
      const trimmed = s.history.slice(0, s.historyIndex + 1);
      trimmed.push(snapshot);
      const capped =
        trimmed.length > HISTORY_LIMIT
          ? trimmed.slice(trimmed.length - HISTORY_LIMIT)
          : trimmed;
      return {
        history: capped,
        historyIndex: capped.length - 1,
        isDirty: true,
      };
    });
  },

  undo: () => {
    const { historyIndex, history } = get();
    if (get().isRestoring || historyIndex <= 0) return;
    void applySnapshot(get, set, history[historyIndex - 1], historyIndex - 1);
  },

  redo: () => {
    const { historyIndex, history } = get();
    if (get().isRestoring || historyIndex >= history.length - 1) return;
    void applySnapshot(get, set, history[historyIndex + 1], historyIndex + 1);
  },

  canUndo: () => get().historyIndex > 0,
  canRedo: () => get().historyIndex < get().history.length - 1,

  clearActiveSide: () => {
    fabricController.clearSide(get().activeSide);
    set({ isDirty: true, selectedObjectId: null });
    get().refreshLayers();
  },

  resetDesign: () => {
    fabricController.clearSide("front");
    fabricController.clearSide("back");
    const product = get().product;
    set({
      shirtColor: product.defaultColor, size: null,
      selectedObjectId: null,
      isDirty: true,
    });
    get().refreshLayers();
    get().pushHistory();
  },

  toProject: (preview) => {
    const s = get();
    const now = new Date().toISOString();
    return {
      revision: s.originalProject?.revision,
      previewAssets: s.originalProject?.previewAssets,
      id: s.projectId,
      name: s.projectName,
      productId: s.product.id,
      shirtColor: s.shirtColor, size: s.size,
      sides: {
        front: { side: "front", fabricJson: fabricController.toJson("front") },
        back: { side: "back", fabricJson: fabricController.toJson("back") },
        leftSleeve: s.originalProject?.sides.leftSleeve ?? { side: "leftSleeve", fabricJson: null },
        rightSleeve: s.originalProject?.sides.rightSleeve ?? { side: "rightSleeve", fabricJson: null },
      } as Record<ShirtSide, { side: ShirtSide; fabricJson: FabricJson | null }>,
      preview: preview ?? null,
      schemaVersion: SCHEMA_VERSION,
      createdAt: now,
      updatedAt: now,
    };
  },
}));

async function applySnapshot(
  get: () => DesignerState,
  set: (partial: Partial<DesignerState>) => void,
  snapshot: HistorySnapshot,
  newIndex: number,
) {
  set({ isRestoring: true });
  await fabricController.applyState(snapshot.sides);
  set({
    shirtColor: snapshot.shirtColor, size: snapshot.size,
    historyIndex: newIndex,
    selectedObjectId: null,
    isRestoring: false,
    isDirty: true,
  });
  get().refreshLayers();
}
