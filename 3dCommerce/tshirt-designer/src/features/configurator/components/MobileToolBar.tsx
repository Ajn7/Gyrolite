"use client";

import { useDesignerStore } from "../store/designerStore";
import { TOOLS } from "./ToolSidebar";
import { cn } from "@/lib/utils";

/** Bottom tool navigation for mobile — opens the editing sheet on tap. */
export function MobileToolBar() {
  const activeTool = useDesignerStore((s) => s.activeTool);
  const setActiveTool = useDesignerStore((s) => s.setActiveTool);
  const setEditorOpen = useDesignerStore((s) => s.setEditorOpen);

  return (
    <nav className="flex items-stretch justify-around border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)]">
      {TOOLS.map((tool) => {
        const active = tool.id === activeTool;
        const Icon = tool.icon;
        return (
          <button
            key={tool.id}
            onClick={() => {
              setActiveTool(tool.id);
              setEditorOpen(true);
            }}
            className={cn(
              "flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition",
              active
                ? "bg-neutral-900 text-white"
                : "text-neutral-500",
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={1.5} />
            {tool.label}
          </button>
        );
      })}
    </nav>
  );
}
