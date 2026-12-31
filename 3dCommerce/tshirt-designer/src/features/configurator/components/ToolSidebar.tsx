"use client";

import {
  Layers,
  Palette,
  Shirt,
  Type,
  UploadCloud,
  type LucideIcon,
} from "lucide-react";
import { useDesignerStore } from "../store/designerStore";
import type { ToolId } from "../types";
import { cn } from "@/lib/utils";

interface ToolDef {
  id: ToolId;
  label: string;
  icon: LucideIcon;
}

export const TOOLS: ToolDef[] = [
  { id: "product", label: "Product", icon: Shirt },
  { id: "upload", label: "Upload", icon: UploadCloud },
  { id: "text", label: "Text", icon: Type },
  { id: "color", label: "Colours", icon: Palette },
  { id: "layers", label: "Layers", icon: Layers },
];

/** Vertical icon rail (desktop). */
export function ToolSidebar() {
  const activeTool = useDesignerStore((s) => s.activeTool);
  const setActiveTool = useDesignerStore((s) => s.setActiveTool);

  return (
    <nav className="flex w-20 shrink-0 flex-col border-r border-neutral-200 bg-white">
      {TOOLS.map((tool, i) => {
        const active = tool.id === activeTool;
        const Icon = tool.icon;
        return (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            title={tool.label}
            aria-pressed={active}
            style={{ animationDelay: `${i * 55}ms` }}
            className={cn(
              "anim-panel-left relative flex flex-col items-center gap-1.5 border-b border-neutral-200 py-4 text-[11px] font-semibold transition",
              active
                ? "bg-neutral-900 text-white"
                : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900",
            )}
          >
            <span
              className={cn(
                "meta absolute left-1.5 top-1 text-[9px]",
                active ? "text-white/50" : "text-neutral-300",
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <Icon className="h-5 w-5" strokeWidth={1.5} />
            {tool.label}
          </button>
        );
      })}
    </nav>
  );
}
