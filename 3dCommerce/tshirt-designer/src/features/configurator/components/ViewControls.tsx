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
    <div className="flex items-center gap-1 rounded-full border border-neutral-200 bg-white/90 p-1 shadow-sm backdrop-blur">
      {VIEWS.map(({ view, label }) => (
        <button
          key={view}
          onClick={() => onSelect(view)}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-medium transition sm:px-4",
            cameraView === view
              ? "bg-neutral-900 text-white"
              : "text-neutral-600 hover:bg-neutral-100",
          )}
        >
          {label}
        </button>
      ))}
      <div className="mx-0.5 h-5 w-px bg-neutral-200" />
      <button
        onClick={resetCamera}
        title="Reset camera"
        aria-label="Reset camera"
        className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
      >
        <RotateCcw className="h-4 w-4" />
      </button>
    </div>
  );
}
