import * as fabric from "fabric";
import { nanoid } from "nanoid";
import { textureBridge } from "../engine/textureBridge";
import { clamp } from "@/lib/utils";
import type {
  FabricJson,
  LayerInfo,
  PrintableArea,
  ShirtSide,
} from "../types";

/** Internal texture resolution per side. 4:5 keeps artwork crisp on the shirt. */
export const CANVAS_W = 768;
export const CANVAS_H = 960;

/** Extra fabric properties that must survive serialization. */
const CUSTOM_PROPS = ["id", "name", "layerKind", "locked", "visible", "originalId", "assetId"];

interface SideCanvas {
  canvas: fabric.Canvas;
  el: HTMLCanvasElement;
  printable: { left: number; top: number; right: number; bottom: number };
}

type Side2D = Extract<ShirtSide, "front" | "back">;

interface ControllerCallbacks {
  onLayersChanged: () => void;
  onSelectionChanged: (id: string | null, kind: "image" | "text" | null) => void;
  /** Fired once per meaningful, undoable action. */
  onCheckpoint: () => void;
}

/**
 * Owns the Fabric.js canvases (one per side) and is the single place that
 * mutates 2D design objects. All object edits funnel through here so that the
 * texture bridge, layers panel, and history stay in sync.
 */
export class FabricController {
  private sides: Partial<Record<Side2D, SideCanvas>> = {};
  private activeSide: Side2D = "front";
  private printableConfig: PrintableArea[] = [];
  private cb: ControllerCallbacks | null = null;
  /** suppress checkpoint/emit noise while programmatically loading */
  private loading = false;

  setCallbacks(cb: ControllerCallbacks) {
    this.cb = cb;
  }

  setPrintableAreas(areas: PrintableArea[]) {
    this.printableConfig = areas;
  }

  private printableFor(side: Side2D) {
    const a = this.printableConfig.find((p) => p.side === side);
    if (!a) return { left: 0, top: 0, right: CANVAS_W, bottom: CANVAS_H };
    return {
      left: a.x * CANVAS_W,
      top: a.y * CANVAS_H,
      right: (a.x + a.width) * CANVAS_W,
      bottom: (a.y + a.height) * CANVAS_H,
    };
  }

  /** Mount a Fabric canvas onto a DOM <canvas> element for a side. */
  mount(side: Side2D, el: HTMLCanvasElement, json: FabricJson | null) {
    if (this.sides[side]) return; // already mounted
    const canvas = new fabric.Canvas(el, {
      width: CANVAS_W,
      height: CANVAS_H,
      backgroundColor: undefined, // transparent — shirt colour shows through
      preserveObjectStacking: true,
      selection: side === this.activeSide,
      enableRetinaScaling: false,
    });

    this.sides[side] = { canvas, el, printable: this.printableFor(side) };
    textureBridge.register(side, el);
    this.wireEvents(side, canvas);

    this.setActiveSide(this.activeSide);
    if (json) return this.loadJson(side, json);
  }

  private wireEvents(side: Side2D, canvas: fabric.Canvas) {
    // Live texture update on every render frame of the active canvas.
    canvas.on("after:render", () => textureBridge.markDirty(side));

    // Constrain interaction to the printable area.
    const constrain = (e: { target?: fabric.FabricObject }) => {
      if (e.target) this.constrainObject(side, e.target);
    };
    canvas.on("object:moving", constrain);
    canvas.on("object:scaling", constrain);
    canvas.on("object:rotating", constrain);

    // Meaningful, undoable edits.
    const checkpoint = () => {
      if (this.loading) return;
      this.cb?.onCheckpoint();
      this.cb?.onLayersChanged();
    };
    canvas.on("object:modified", checkpoint);

    canvas.on("selection:created", () => this.emitSelection());
    canvas.on("selection:updated", () => this.emitSelection());
    canvas.on("selection:cleared", () => this.emitSelection());
  }

  private emitSelection() {
    if (this.loading) return;
    const active = this.sides[this.activeSide]?.canvas.getActiveObject() as
      | (fabric.FabricObject & { id?: string; layerKind?: "image" | "text" })
      | undefined;
    this.cb?.onSelectionChanged(active?.id ?? null, active?.layerKind ?? null);
  }

  private constrainObject(side: Side2D, obj: fabric.FabricObject) {
    const p = this.sides[side]!.printable;
    obj.setCoords();
    const bounds = obj.getBoundingRect();
    // Keep oversized layers editable for resizing; preflight reports the overflow.
    const left = clamp(bounds.left, p.left, Math.max(p.left, p.right - bounds.width));
    const top = clamp(bounds.top, p.top, Math.max(p.top, p.bottom - bounds.height));
    obj.set({ left: obj.left + left - bounds.left, top: obj.top + top - bounds.top });
    obj.setCoords();
  }

  setActiveSide(side: Side2D) {
    this.activeSide = side;
    for (const key of Object.keys(this.sides) as Side2D[]) {
      const sc = this.sides[key]!;
      const isActive = key === side;
      sc.canvas.selection = isActive;
      sc.canvas.forEachObject((o) => {
        const locked = (o as fabric.FabricObject & { locked?: boolean }).locked;
        o.selectable = isActive && !locked;
        o.evented = isActive && !locked;
      });
      if (!isActive) sc.canvas.discardActiveObject();
      sc.canvas.requestRenderAll();
    }
    this.emitSelection();
  }

  private active(): fabric.Canvas | null {
    return this.sides[this.activeSide]?.canvas ?? null;
  }

  // ---- object creation -------------------------------------------------

  async addImage(dataUrl: string, name = "Image", originalId?: string) {
    const canvas = this.active();
    if (!canvas) return;
    const img = await fabric.FabricImage.fromURL(dataUrl, {
      crossOrigin: "anonymous",
    });
    const p = this.sides[this.activeSide]!.printable;
    const maxW = (p.right - p.left) * 0.7;
    const maxH = (p.bottom - p.top) * 0.7;
    const scale = Math.min(maxW / img.width!, maxH / img.height!, 1);
    img.scale(scale);
    this.tag(img, name, "image");
    if (originalId) img.set("originalId", originalId);
    img.set({
      left: (p.left + p.right) / 2 - img.getScaledWidth() / 2,
      top: (p.top + p.bottom) / 2 - img.getScaledHeight() / 2,
    });
    canvas.add(img);
    canvas.setActiveObject(img);
    canvas.requestRenderAll();
    this.afterCreate();
  }

  addText(text = "Your Text") {
    const canvas = this.active();
    if (!canvas) return;
    const p = this.sides[this.activeSide]!.printable;
    const tb = new fabric.Textbox(text, {
      fontFamily: "Inter",
      fontSize: 72,
      fill: "#111111",
      textAlign: "center",
      width: (p.right - p.left) * 0.8,
    });
    this.tag(tb, text, "text");
    tb.set({
      left: (p.left + p.right) / 2 - tb.getScaledWidth() / 2,
      top: (p.top + p.bottom) / 2 - tb.getScaledHeight() / 2,
    });
    canvas.add(tb);
    canvas.setActiveObject(tb);
    canvas.requestRenderAll();
    this.afterCreate();
  }

  private tag(obj: fabric.FabricObject, name: string, kind: "image" | "text") {
    obj.set({
      id: nanoid(8),
      name,
      layerKind: kind,
      locked: false,
      cornerColor: "#ffffff",
      cornerStrokeColor: "#2f4bd6",
      borderColor: "#2f4bd6",
      cornerSize: 12,
      transparentCorners: false,
      cornerStyle: "circle",
      padding: 4,
    });
  }

  private afterCreate() {
    if (this.loading) return;
    this.cb?.onCheckpoint();
    this.cb?.onLayersChanged();
    this.emitSelection();
  }

  // ---- object mutation -------------------------------------------------

  /** Update the active object's properties (from the properties panel). */
  updateActiveObject(props: Record<string, unknown>, checkpoint = true) {
    const canvas = this.active();
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    obj.set(props);
    this.constrainObject(this.activeSide, obj);
    obj.setCoords();
    canvas.requestRenderAll();
    if (checkpoint && !this.loading) {
      this.cb?.onCheckpoint();
      this.cb?.onLayersChanged();
    }
  }

  getActiveObject(): fabric.FabricObject | null {
    return this.active()?.getActiveObject() ?? null;
  }

  private findById(id: string): fabric.FabricObject | null {
    const canvas = this.active();
    if (!canvas) return null;
    return (
      canvas
        .getObjects()
        .find((o) => (o as fabric.FabricObject & { id?: string }).id === id) ??
      null
    );
  }

  selectById(id: string) {
    const canvas = this.active();
    const obj = this.findById(id);
    if (canvas && obj) {
      canvas.setActiveObject(obj);
      canvas.requestRenderAll();
      this.emitSelection();
    }
  }

  deleteSelected() {
    const canvas = this.active();
    if (!canvas) return;
    const objs = canvas.getActiveObjects();
    if (!objs.length) return;
    objs.forEach((o) => canvas.remove(o));
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    this.afterMutation();
  }

  async duplicateSelected() {
    const canvas = this.active();
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    const cloned = await obj.clone(CUSTOM_PROPS);
    this.tag(
      cloned,
      ((obj as fabric.FabricObject & { name?: string }).name ?? "Copy") +
        " copy",
      (obj as fabric.FabricObject & { layerKind?: "image" | "text" })
        .layerKind ?? "image",
    );
    cloned.set({ left: (obj.left ?? 0) + 24, top: (obj.top ?? 0) + 24 });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.requestRenderAll();
    this.afterMutation();
  }

  setVisibility(id: string, visible: boolean) {
    const obj = this.findById(id);
    if (!obj) return;
    obj.set({ visible });
    this.active()?.requestRenderAll();
    this.afterMutation();
  }

  setLocked(id: string, locked: boolean) {
    const obj = this.findById(id) as
      | (fabric.FabricObject & { locked?: boolean })
      | null;
    if (!obj) return;
    obj.set({
      locked,
      lockMovementX: locked,
      lockMovementY: locked,
      lockScalingX: locked,
      lockScalingY: locked,
      lockRotation: locked,
      selectable: !locked,
      evented: !locked,
    });
    if (locked) this.active()?.discardActiveObject();
    this.active()?.requestRenderAll();
    this.afterMutation();
  }

  rename(id: string, name: string) {
    const obj = this.findById(id);
    if (!obj) return;
    obj.set({ name });
    this.afterMutation();
  }

  // ---- ordering --------------------------------------------------------

  bringForward() {
    const c = this.active();
    const o = c?.getActiveObject();
    if (c && o) {
      c.bringObjectForward(o);
      c.requestRenderAll();
      this.afterMutation();
    }
  }
  sendBackward() {
    const c = this.active();
    const o = c?.getActiveObject();
    if (c && o) {
      c.sendObjectBackwards(o);
      c.requestRenderAll();
      this.afterMutation();
    }
  }
  bringToFront() {
    const c = this.active();
    const o = c?.getActiveObject();
    if (c && o) {
      c.bringObjectToFront(o);
      c.requestRenderAll();
      this.afterMutation();
    }
  }
  sendToBack() {
    const c = this.active();
    const o = c?.getActiveObject();
    if (c && o) {
      c.sendObjectToBack(o);
      c.requestRenderAll();
      this.afterMutation();
    }
  }

  /** Reorder a layer to a new visual index (0 = top of the layers list). */
  moveLayerToIndex(id: string, topIndex: number) {
    const c = this.active();
    const obj = this.findById(id);
    if (!c || !obj) return;
    const count = c.getObjects().length;
    // layers list is top-first; fabric stack index is bottom-first.
    const stackIndex = clamp(count - 1 - topIndex, 0, count - 1);
    c.moveObjectTo(obj, stackIndex);
    c.requestRenderAll();
    this.afterMutation();
  }

  centerHorizontally() {
    const c = this.active();
    const o = c?.getActiveObject();
    if (!c || !o) return;
    const p = this.sides[this.activeSide]!.printable;
    o.set({ left: (p.left + p.right) / 2 - o.getScaledWidth() / 2 });
    o.setCoords();
    c.requestRenderAll();
    this.afterMutation();
  }
  centerVertically() {
    const c = this.active();
    const o = c?.getActiveObject();
    if (!c || !o) return;
    const p = this.sides[this.activeSide]!.printable;
    o.set({ top: (p.top + p.bottom) / 2 - o.getScaledHeight() / 2 });
    o.setCoords();
    c.requestRenderAll();
    this.afterMutation();
  }

  nudge(dx: number, dy: number) {
    const c = this.active();
    const o = c?.getActiveObject();
    if (!c || !o) return;
    o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy });
    this.constrainObject(this.activeSide, o);
    o.setCoords();
    c.requestRenderAll();
    this.afterMutation();
  }

  private afterMutation() {
    if (this.loading) return;
    this.cb?.onCheckpoint();
    this.cb?.onLayersChanged();
    this.emitSelection();
  }

  // ---- layers / selection queries -------------------------------------

  getLayers(side: Side2D = this.activeSide): LayerInfo[] {
    const canvas = this.sides[side]?.canvas;
    if (!canvas) return [];
    const active = canvas.getActiveObject();
    const activeId = (active as fabric.FabricObject & { id?: string })?.id;
    // top layer first
    return canvas
      .getObjects()
      .slice()
      .reverse()
      .map((o) => {
        const obj = o as fabric.FabricObject & {
          id?: string;
          name?: string;
          layerKind?: "image" | "text";
          locked?: boolean;
        };
        return {
          id: obj.id ?? "",
          name: obj.name ?? "Layer",
          kind: obj.layerKind ?? "image",
          visible: obj.visible !== false,
          locked: !!obj.locked,
          selected: obj.id === activeId,
        };
      });
  }

  clearSelection() {
    const c = this.active();
    if (c) {
      c.discardActiveObject();
      c.requestRenderAll();
      this.emitSelection();
    }
  }

  // ---- serialization / history ----------------------------------------

  toJson(side: Side2D): FabricJson | null {
    const canvas = this.sides[side]?.canvas;
    if (!canvas) return null;
    const json = canvas.toObject(CUSTOM_PROPS) as unknown as FabricJson;
    return json.objects.length ? json : null;
  }

  captureState(): Record<Side2D, FabricJson | null> {
    return { front: this.toJson("front"), back: this.toJson("back") };
  }

  async loadJson(side: Side2D, json: FabricJson | null) {
    const canvas = this.sides[side]?.canvas;
    if (!canvas) return;
    this.loading = true;
    try {
      canvas.discardActiveObject();
      if (!json || !json.objects?.length) {
        canvas.remove(...canvas.getObjects());
      } else {
        await canvas.loadFromJSON(json);
      }
      canvas.backgroundColor = "";
      canvas.requestRenderAll();
      textureBridge.markDirty(side);
    } finally {
      this.loading = false;
    }
    this.setActiveSide(this.activeSide);
    this.cb?.onLayersChanged();
  }

  /** Restore both sides from a history snapshot (no new checkpoint). */
  async applyState(state: Record<Side2D, FabricJson | null>) {
    await this.loadJson("front", state.front);
    await this.loadJson("back", state.back);
    this.emitSelection();
  }

  clearSide(side: Side2D) {
    void this.loadJson(side, null);
    this.cb?.onCheckpoint();
  }

  /** A clean data-URL of a side's artwork (no guides — guides are CSS). */
  exportSide(side: Side2D, multiplier = 1): string | null {
    const canvas = this.sides[side]?.canvas;
    if (!canvas) return null;
    const prev = canvas.getActiveObject();
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    const url = canvas.toDataURL({ format: "png", multiplier });
    if (prev) canvas.setActiveObject(prev);
    canvas.requestRenderAll();
    return url;
  }

  dispose() {
    for (const key of Object.keys(this.sides) as Side2D[]) {
      this.sides[key]!.canvas.dispose();
      textureBridge.unregister(key);
    }
    this.sides = {};
    this.cb = null;
  }
}
