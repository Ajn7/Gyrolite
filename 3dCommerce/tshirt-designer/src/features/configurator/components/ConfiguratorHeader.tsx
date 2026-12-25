"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Download,
  Loader2,
  Redo2,
  RotateCcw,
  Save,
  Shirt,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useDesignerStore } from "../store/designerStore";
import { designRepository } from "../services/LocalDesignRepository";
import { ExportEngine } from "../engine/ExportEngine";
import { ExportDialog } from "./ExportDialog";

export function ConfiguratorHeader() {
  const projectName = useDesignerStore((s) => s.projectName);
  const isDirty = useDesignerStore((s) => s.isDirty);
  const undo = useDesignerStore((s) => s.undo);
  const redo = useDesignerStore((s) => s.redo);
  const canUndo = useDesignerStore((s) => s.canUndo());
  const canRedo = useDesignerStore((s) => s.canRedo());
  const resetDesign = useDesignerStore((s) => s.resetDesign);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportImages, setExportImages] = useState<{
    front: string | null;
    back: string | null;
  } | null>(null);

  const handleSave = async () => {
    setSaving(true);
    const store = useDesignerStore.getState();
    const engine = new ExportEngine(store.setCameraView);
    const preview = await engine.exportFront();
    await designRepository.saveDesign(store.toProject(preview));
    useDesignerStore.setState({ isDirty: false });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const handleExport = async () => {
    setExporting(true);
    const store = useDesignerStore.getState();
    const engine = new ExportEngine(store.setCameraView);
    const images = await engine.exportBoth();
    setExporting(false);
    setExportImages(images);
  };

  const setName = (name: string) =>
    useDesignerStore.setState({ projectName: name, isDirty: true });

  return (
    <header className="flex h-14 items-center gap-2 border-b border-neutral-200 bg-white px-3 sm:px-4">
      <Link
        href="/"
        className="flex items-center gap-2 text-neutral-900"
        title="Home"
      >
        <span className="flex h-8 w-8 items-center justify-center bg-neutral-900 text-white sm:hidden">
          <Shirt className="h-4 w-4" />
        </span>
        <span className="hidden text-sm font-bold uppercase tracking-[0.18em] sm:block">
          GYROLITe
        </span>
      </Link>

      <div className="mx-1 hidden h-6 w-px bg-neutral-200 sm:block" />

      <input
        value={projectName}
        onChange={(e) => setName(e.target.value)}
        aria-label="Design name"
        className="min-w-0 flex-1 px-2 py-1.5 border-b border-transparent text-sm font-semibold text-neutral-900 outline-none hover:border-neutral-300 focus:border-neutral-900 sm:max-w-xs"
      />

      <div className="flex items-center gap-1">
        <IconBtn title="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo}>
          <Undo2 className="h-4 w-4" />
        </IconBtn>
        <IconBtn title="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo}>
          <Redo2 className="h-4 w-4" />
        </IconBtn>
        <IconBtn
          title="Reset design"
          onClick={() => setConfirmReset(true)}
          className="hidden sm:inline-flex"
        >
          <RotateCcw className="h-4 w-4" />
        </IconBtn>
      </div>

      <div className="mx-1 h-6 w-px bg-neutral-200" />

      <Button
        variant="outline"
        size="sm"
        onClick={handleSave}
        disabled={saving}
        className="gap-1.5"
      >
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : saved ? (
          <Check className="h-4 w-4" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        <span className="hidden sm:inline">
          {saved ? "Saved" : isDirty ? "Save" : "Saved"}
        </span>
      </Button>

      <Button
        variant="accent"
        size="sm"
        onClick={handleExport}
        disabled={exporting}
        className="gap-1.5"
      >
        {exporting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        <span className="hidden sm:inline">Export</span>
      </Button>

      <ConfirmDialog
        open={confirmReset}
        title="Reset the entire design?"
        description="This clears all artwork on the front and back and restores the default colour. This can be undone."
        confirmLabel="Reset design"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDesign();
          setConfirmReset(false);
        }}
      />

      {exportImages && (
        <ExportDialog
          images={exportImages}
          projectName={projectName}
          onClose={() => setExportImages(null)}
        />
      )}
    </header>
  );
}

function IconBtn({
  title,
  onClick,
  disabled,
  className,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={
        "flex h-9 w-9 items-center justify-center text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-30 " +
        (className ?? "")
      }
    >
      {children}
    </button>
  );
}
