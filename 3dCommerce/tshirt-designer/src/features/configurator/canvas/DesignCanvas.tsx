"use client";

import { useEffect, useRef, useState } from "react";
import { fabricController } from "../store/controllerSingleton";
import { useDesignerStore } from "../store/designerStore";
import { CANVAS_W, CANVAS_H } from "./FabricController";
import type { DesignProject, PrintableArea } from "../types";

interface DesignCanvasProps {
  /** Displayed width in px; height derives from the 4:5 texture ratio. */
  displayWidth?: number;
  recovered?: boolean;
  /** Optional saved design to hydrate the canvases with on first mount. */
  initialProject?: DesignProject | null;
}

/**
 * Mounts the two Fabric.js canvases (front + back) and connects controller
 * events to the Zustand store. The inactive side stays mounted (its texture
 * keeps rendering on the 3D shirt) but hidden and non-interactive.
 *
 * The printable boundary is a CSS overlay, never drawn on the canvas pixels, so
 * it never leaks into the 3D texture or exports.
 */
export function DesignCanvas({
  displayWidth = 320,
  recovered = false,
  initialProject,
}: DesignCanvasProps) {
  const frontRef = useRef<HTMLCanvasElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState("");
  const mounted = useRef(false);

  const activeSide = useDesignerStore((s) => s.activeSide);
  const product = useDesignerStore((s) => s.product);
  const refreshLayers = useDesignerStore((s) => s.refreshLayers);
  const setSelectedObjectId = useDesignerStore((s) => s.setSelectedObjectId);
  const setActiveTool = useDesignerStore((s) => s.setActiveTool);
  const pushHistory = useDesignerStore((s) => s.pushHistory);

  const scale = displayWidth / CANVAS_W;
  const displayHeight = CANVAS_H * scale;

  useEffect(() => {
    if (mounted.current || !frontRef.current || !backRef.current) return;
    mounted.current = true;

    fabricController.setPrintableAreas(product.printableAreas);
    fabricController.setCallbacks({
      onLayersChanged: () => refreshLayers(),
      onSelectionChanged: (id, kind) => {
        setSelectedObjectId(id);
        // Reveal the matching controls when a user picks an object on canvas.
        if (id && kind) {
          const tool = useDesignerStore.getState().activeTool;
          if (tool === "product" || tool === "color") {
            setActiveTool(kind === "text" ? "text" : "upload");
          }
        }
      },
      onCheckpoint: () => {
        pushHistory();
        useDesignerStore.getState().bumpObject();
      },
    });

    let cancelled = false;
    fabricController.setActiveSide("front");
    const front = fabricController.mount(
      "front",
      frontRef.current,
      initialProject?.sides.front.fabricJson ?? null,
    );
    const back = fabricController.mount(
      "back",
      backRef.current,
      initialProject?.sides.back.fabricJson ?? null,
    );

    Promise.all([front, back, document.fonts.ready]).then(() => {
      if (cancelled) return;
      pushHistory();
      refreshLayers();
      useDesignerStore.setState({ isDirty: recovered, canvasReady: true });
    }).catch(() => {
      if (!cancelled) setError("Could not load all artwork. Reopen the saved design to retry.");
    });

    return () => {
      cancelled = true;
      fabricController.dispose();
      mounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const printable = product.printableAreas.find((p) => p.side === activeSide);

  return (
    <div
      className="relative select-none"
      style={{ width: displayWidth, height: displayHeight }}
    >
      {/* checkerboard-ish surface to hint transparency of the print area */}
      <div className="absolute inset-0 bg-neutral-100 ring-1 ring-neutral-200" />

      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `scale(${scale})`, width: CANVAS_W, height: CANVAS_H }}
      >
        <div style={{ display: activeSide === "front" ? "block" : "none" }}>
          <canvas ref={frontRef} />
        </div>
        <div
          className="absolute left-0 top-0"
          style={{ display: activeSide === "back" ? "block" : "none" }}
        >
          <canvas ref={backRef} />
        </div>
      </div>

      {error && <p role="alert" className="absolute inset-0 bg-white p-3">{error}</p>}
      {printable && (
        <PrintableGuide
          printable={printable}
          displayWidth={displayWidth}
          displayHeight={displayHeight}
        />
      )}
    </div>
  );
}

function PrintableGuide({
  printable,
  displayWidth,
  displayHeight,
}: {
  printable: PrintableArea;
  displayWidth: number;
  displayHeight: number;
}) {
  return (
    <div
      className="pointer-events-none absolute border border-dashed border-neutral-900/70"
      style={{
        left: printable.x * displayWidth,
        top: printable.y * displayHeight,
        width: printable.width * displayWidth,
        height: printable.height * displayHeight,
      }}
    >
      <span className="absolute -top-5 left-0 text-[10px] font-medium uppercase tracking-wide text-neutral-900">
        Print area
      </span>
    </div>
  );
}
