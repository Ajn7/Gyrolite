"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, Eraser, Loader2, Maximize2, X } from "lucide-react";
import { ShirtViewer } from "../three/ShirtViewer";
import { DesignCanvas } from "../canvas/DesignCanvas";
import { ConfiguratorHeader } from "./ConfiguratorHeader";
import { ToolSidebar, TOOLS } from "./ToolSidebar";
import { MobileToolBar } from "./MobileToolBar";
import { PanelContent } from "./PropertiesPanel";
import { ViewControls } from "./ViewControls";
import { useDesignerStore } from "../store/designerStore";
import { designRepository } from "../services/LocalDesignRepository";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { DesignProject } from "../types";
import { cn } from "@/lib/utils";

export function Configurator() {
  useKeyboardShortcuts();
  const searchParams = useSearchParams();

  const [ready, setReady] = useState(false);
  const [initialProject, setInitialProject] = useState<DesignProject | null>(
    null,
  );

  const activeTool = useDesignerStore((s) => s.activeTool);
  const activeSide = useDesignerStore((s) => s.activeSide);
  const isEditorOpen = useDesignerStore((s) => s.isEditorOpen);
  const setEditorOpen = useDesignerStore((s) => s.setEditorOpen);
  const clearActiveSide = useDesignerStore((s) => s.clearActiveSide);

  const [editorCardOpen, setEditorCardOpen] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const id = searchParams.get("id");
      const project = id ? await designRepository.loadDesign(id) : null;
      if (cancelled) return;
      useDesignerStore.getState().initProject(project);
      setInitialProject(project);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeToolLabel = TOOLS.find((t) => t.id === activeTool)?.label;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-neutral-50">
      <ConfiguratorHeader />

      <div className="flex min-h-0 flex-1">
        {/* Desktop tool rail */}
        <div className="hidden md:block">
          <ToolSidebar />
        </div>

        {/* Center viewport */}
        <main className="relative min-w-0 flex-1">
          {ready ? (
            <ShirtViewer />
          ) : (
            <div className="flex h-full items-center justify-center text-neutral-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}

          {/* Floating 2D editor card */}
          {ready && (
            <div className="pointer-events-none absolute inset-0">
              <div className="pointer-events-auto absolute bottom-20 left-3 sm:bottom-6 sm:left-6">
                <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white/95 shadow-lg backdrop-blur">
                  <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-3 py-2">
                    <span className="text-xs font-semibold text-neutral-700">
                      2D Editor ·{" "}
                      <span className="capitalize text-indigo-600">
                        {activeSide}
                      </span>
                    </span>
                    <div className="flex items-center gap-0.5">
                      <button
                        title="Clear this side"
                        onClick={() => setConfirmClear(true)}
                        className="flex h-6 w-6 items-center justify-center rounded text-neutral-400 hover:bg-neutral-100 hover:text-red-500"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                      </button>
                      <button
                        title={editorCardOpen ? "Minimise" : "Expand"}
                        onClick={() => setEditorCardOpen((v) => !v)}
                        className="flex h-6 w-6 items-center justify-center rounded text-neutral-400 hover:bg-neutral-100"
                      >
                        {editorCardOpen ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className={cn("p-3", !editorCardOpen && "hidden")}>
                    <DesignCanvas
                      displayWidth={248}
                      initialProject={initialProject}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom-centre view controls */}
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 sm:bottom-6">
            <ViewControls />
          </div>
        </main>

        {/* Desktop properties panel */}
        <aside className="hidden w-80 shrink-0 flex-col border-l border-neutral-200 bg-white md:flex">
          <div className="border-b border-neutral-100 px-5 py-3">
            <h2 className="text-sm font-semibold text-neutral-900">
              {activeToolLabel}
            </h2>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <PanelContent />
          </div>
        </aside>
      </div>

      {/* Mobile bottom tool bar */}
      <div className="md:hidden">
        <MobileToolBar />
      </div>

      {/* Mobile editing sheet */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 transform rounded-t-2xl border-t border-neutral-200 bg-white shadow-2xl transition-transform duration-300 md:hidden",
          isEditorOpen ? "translate-y-0" : "translate-y-full",
        )}
        style={{ maxHeight: "70dvh" }}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
          <div className="mx-auto h-1 w-10 rounded-full bg-neutral-200" />
          <button
            onClick={() => setEditorOpen(false)}
            className="absolute right-3 flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
            aria-label="Close editor"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[60dvh] overflow-y-auto p-5 pb-24">
          <PanelContent />
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title={`Clear all artwork from the ${activeSide}?`}
        description="Everything on this side will be removed. This can be undone."
        confirmLabel="Clear side"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearActiveSide();
          setConfirmClear(false);
        }}
      />
    </div>
  );
}
