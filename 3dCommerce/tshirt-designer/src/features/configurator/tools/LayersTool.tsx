"use client";

import { useState } from "react";
import {
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Lock,
  Trash2,
  Type,
  Unlock,
} from "lucide-react";
import { useDesignerStore } from "../store/designerStore";
import { cn } from "@/lib/utils";

/** Layer stack with drag-reorder, visibility, lock, rename and delete. */
export function LayersTool() {
  const layers = useDesignerStore((s) => s.layers);
  const selectLayer = useDesignerStore((s) => s.selectLayer);
  const toggleVisibility = useDesignerStore((s) => s.toggleLayerVisibility);
  const toggleLock = useDesignerStore((s) => s.toggleLayerLock);
  const renameLayer = useDesignerStore((s) => s.renameLayer);
  const reorderLayer = useDesignerStore((s) => s.reorderLayer);
  const selectedId = useDesignerStore((s) => s.selectedObjectId);
  const deleteSelected = useDesignerStore((s) => s.deleteSelected);

  const [dragId, setDragId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-neutral-900">Layers</h3>
        <p className="mt-1 text-xs text-neutral-500">
          Drag to reorder. Top layers sit in front.
        </p>
      </div>

      {layers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 p-6 text-center text-xs text-neutral-400">
          No layers yet. Add an image or text to get started.
        </div>
      ) : (
        <ul className="space-y-1.5">
          {layers.map((layer, index) => {
            const selected = layer.id === selectedId;
            return (
              <li
                key={layer.id}
                draggable
                onDragStart={() => setDragId(layer.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId && dragId !== layer.id) {
                    reorderLayer(dragId, index);
                  }
                  setDragId(null);
                }}
                onClick={() => selectLayer(layer.id)}
                className={cn(
                  "group flex items-center gap-2 rounded-lg border p-2 transition",
                  selected
                    ? "border-indigo-400 bg-indigo-50/60"
                    : "border-neutral-200 hover:bg-neutral-50",
                  !layer.visible && "opacity-50",
                )}
              >
                <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-neutral-300" />
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-neutral-100 text-neutral-500">
                  {layer.kind === "text" ? (
                    <Type className="h-3.5 w-3.5" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5" />
                  )}
                </span>

                {editingId === layer.id ? (
                  <input
                    autoFocus
                    defaultValue={layer.name}
                    onClick={(e) => e.stopPropagation()}
                    onBlur={(e) => {
                      renameLayer(layer.id, e.target.value || layer.name);
                      setEditingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                    }}
                    className="min-w-0 flex-1 rounded border border-indigo-300 px-1 text-xs outline-none"
                  />
                ) : (
                  <span
                    className="min-w-0 flex-1 truncate text-xs font-medium text-neutral-700"
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEditingId(layer.id);
                    }}
                  >
                    {layer.name}
                  </span>
                )}

                <IconToggle
                  label={layer.visible ? "Hide layer" : "Show layer"}
                  onClick={() => toggleVisibility(layer.id)}
                >
                  {layer.visible ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                </IconToggle>
                <IconToggle
                  label={layer.locked ? "Unlock layer" : "Lock layer"}
                  onClick={() => toggleLock(layer.id)}
                >
                  {layer.locked ? (
                    <Lock className="h-3.5 w-3.5 text-amber-500" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" />
                  )}
                </IconToggle>
                <IconToggle
                  label="Delete layer"
                  onClick={() => {
                    selectLayer(layer.id);
                    deleteSelected();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-neutral-400 group-hover:text-red-500" />
                </IconToggle>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function IconToggle({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="flex h-6 w-6 items-center justify-center rounded text-neutral-500 hover:bg-neutral-200"
    >
      {children}
    </button>
  );
}
