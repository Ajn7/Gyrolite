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
import { cloudDesigns } from "../services/SupabaseDesignRepository";
import { prepareOrder } from "../services/prepareOrder";
import { call } from "@gyrolite/contracts/Commerce";
import { useSearchParams } from "next/navigation";
import { ExportEngine } from "../engine/ExportEngine";
import { ExportDialog } from "./ExportDialog";
import { SizePicker } from "@/features/commerce/components/SizePicker";
import { guestBag } from "@/features/commerce/browser";
import { addDesignToBag } from "@/features/commerce/lib/addToBag";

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

  const [error, setError] = useState("");
  const ready = useDesignerStore((s) => s.canvasReady && !s.isRestoring);
  const search=useSearchParams();
  const localRecoveryKey="tshirt-designer:recovery:"+(search.get("id")??"new");
  const line = search.get("line");
  const [picking, setPicking] = useState(false);

  /**
   * Capture both previews behind a viewport mask, so the camera rotating to the
   * back and back to the front isn't seen as a glitch. The mask is held a beat
   * longer than the capture to cover the camera easing home.
   */
  const captureBoth = async () => {
    const store = useDesignerStore.getState();
    store.setCapturing(true);
    try {
      return await new ExportEngine(store.setCameraView).exportBoth();
    } finally {
      setTimeout(() => useDesignerStore.getState().setCapturing(false), 600);
    }
  };

  /** Resolves true when the design was saved (errors are shown in the bar). */
  const handleSave = async (cart=false, copy=false): Promise<boolean> => {
    const store = useDesignerStore.getState();
    if (!store.canvasReady || store.isRestoring) return false;
    const project = store.toProject();
    const stillCurrent=()=>{
      const latest=useDesignerStore.getState().toProject();
      return project.id===latest.id && project.name===latest.name && project.size===latest.size &&
        project.shirtColor===latest.shirtColor && JSON.stringify(project.sides)===JSON.stringify(latest.sides);
    };
    setSaving(true);
    setError("");
    try {
      const images = await captureBoth();
      if(!stillCurrent())throw Error("The design changed while previews were being captured. Save again to include your latest edits.");
      const document = { ...project, preview: images.front, backPreview: images.back };
      if (copy || (line && !cart)) {
        await designRepository.saveDesign({...document,revision:undefined,id:crypto.randomUUID(),name:document.name+" (copy)"});
        setError("A separate editable copy was saved to My designs.");
        return true;
      }
      if (line && cart && project.revision) {
        await call("replace-line",{line,expected:project.revision.id,design:await prepareOrder(document)});
      } else if (project.revision) {
        const result = await cloudDesigns.save(document);
        useDesignerStore.setState({ originalProject: result });
        if(cart) await call("cart",{line,revision:result.revision!.id,quantity:1});
      } else {
        await designRepository.saveDesign(document);
        if(cart) await call("import",{design:await prepareOrder(document)});
      }
      if(cart) { window.location.assign("/account"); return true; }
      if (stillCurrent()) {
        if(!project.revision){try{localStorage.removeItem(localRecoveryKey);}catch{}}
        useDesignerStore.setState({ isDirty: false });
        setSaved(true);
        setTimeout(() => setSaved(false), 1800);
      }
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Save failed. Keep this tab open and retry.");
      return false;
    } finally {
      store.setCameraView(store.cameraView);
      setSaving(false);
    }
  };

  /** Save the design in this browser in the chosen size, then add it to the guest bag. */
  const addToBag = (size: string) => {
    setPicking(false);
    return addDesignToBag(size, {
      setSize: (value) => useDesignerStore.setState({ size: value, isDirty: true }),
      project: () => useDesignerStore.getState().toProject(),
      save: () => handleSave(),
      addToServerCart: async () => void (await handleSave(true)),
      bag: guestBag(),
      navigate: (path) => window.location.assign(path),
    });
  };

  const handleExport = async () => {
    const store = useDesignerStore.getState();
    setExporting(true);
    setError("");
    try {
      setExportImages(await captureBoth());
    } catch {
      setError("Could not export both previews. Please retry.");
    } finally {
      store.setCameraView(store.cameraView);
      setExporting(false);
    }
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
        onClick={() => handleSave()}
        aria-label={line?"Save as local copy":"Save design"}
        disabled={!ready || saving || exporting}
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
        aria-label="Export previews"
        disabled={!ready || saving || exporting}
        className="gap-1.5"
      >
        {exporting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        <span className="hidden sm:inline">Export</span>
      </Button>

      {error && <div role="alert" className="absolute inset-x-0 top-14 z-50 bg-red-50 px-4 py-2 text-sm">{error} {error.toLowerCase().includes("stale")&&<><button onClick={()=>window.location.reload()} className="underline">Reload revision</button> <button className="underline" onClick={()=>handleSave(false,true)}>Save as local copy</button></>}</div>}
      {line ? (
        <button className="text-xs font-semibold" aria-label="Update cart line" disabled={!ready||saving||exporting} onClick={()=>handleSave(true)}>Update line</button>
      ) : (
        <Button variant="primary" size="sm" disabled={!ready||saving||exporting} onClick={()=>setPicking(true)}>
          Add to bag
        </Button>
      )}
      <Link className="text-xs underline" href="/orders">Orders</Link>
      {picking && (
        <div role="dialog" aria-modal="true" aria-label="Choose a size" className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={(e)=>{if(e.target===e.currentTarget)setPicking(false);}}>
          <div className="w-full max-w-sm bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="meta text-neutral-500">Choose a size</span>
              <button className="text-sm underline" onClick={()=>setPicking(false)}>Close</button>
            </div>
            <SizePicker onAdd={addToBag} />
          </div>
        </div>
      )}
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
