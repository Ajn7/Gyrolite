"use client";

import { RotateCcw } from "lucide-react";
import { useDesignerStore } from "../store/designerStore";
import type { CameraView } from "../types";
import { cn } from "@/lib/utils";

const VIEWS: { view: CameraView; label: string }[] = [
  { view: "front", label: "Front" },
  { view: "back", label: "Back" },
  { view: "left", label: "Left" },
  { view: "right", label: "Right" },
];

/** Bottom-centre camera + side controls. */
export function ViewControls() {
  const cameraView = useDesignerStore((s) => s.cameraView);
  const setCameraView = useDesignerStore((s) => s.setCameraView);
  const setActiveSide = useDesignerStore((s) => s.setActiveSide);
  const resetCamera = useDesignerStore((s) => s.resetCamera);

  const onSelect = (view: CameraView) => {
    // Front/Back also switch the active design side; left/right just orbit.
    if (view === "front" || view === "back") setActiveSide(view);
    else setCameraView(view);
  };

  return (
    <div className="flex items-stretch border border-neutral-900 bg-white">
      {VIEWS.map(({ view, label }, i) => (
        <button
          key={view}
          onClick={() => onSelect(view)}
          aria-pressed={cameraView === view}
          className={cn(
            "flex items-baseline px-3 py-2 text-xs font-semibold transition sm:px-4",
            i > 0 && "border-l border-neutral-200",
            cameraView === view
              ? "bg-neutral-900 text-white"
              : "text-neutral-700 hover:bg-neutral-100",
          )}
        >
          <span className="idx hidden opacity-60 sm:inline">
            {String(i + 1).padStart(2, "0")}
          </span>
          {label}
        </button>
      ))}
      <button
        onClick={resetCamera}
        title="Reset camera"
        aria-label="Reset camera"
        className="flex w-9 items-center justify-center border-l border-neutral-200 text-neutral-700 hover:bg-neutral-100"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
