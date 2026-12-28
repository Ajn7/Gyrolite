"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloud, ImageOff } from "lucide-react";
import { useDesignerStore } from "../store/designerStore";
import { rememberOriginal } from "../services/originals";
import { cn } from "@/lib/utils";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
const MAX_BYTES = 12 * 1024 * 1024; // 12 MB
const MAX_DIM = 2048; // downscale huge raster uploads once, preserving quality

/**
 * Load an image file into a data-URL. Large raster images are downscaled a
 * single time (never repeatedly) to keep textures light without visible loss.
 */
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const src = reader.result as string;
      if (file.type === "image/svg+xml") return resolve(src);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
        if (scale === 1) return resolve(src);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const type = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
        resolve(canvas.toDataURL(type, 0.92));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function UploadTool() {
  const addImage = useDesignerStore((s) => s.addImage);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      setError(null);
      if (!ACCEPTED.includes(file.type)) {
        setError("Use a PNG, JPG, WEBP, or SVG file.");
        return;
      }
      if (file.size > MAX_BYTES) {
        setError("That file is over 12 MB. Try a smaller image.");
        return;
      }
      setBusy(true);
      try {
        const dataUrl = await fileToDataUrl(file);
        const originalId = await rememberOriginal(file);
        await addImage(dataUrl, file.name.replace(/\.[^.]+$/, ""), originalId);
      } catch {
        setError("We couldn't process that image.");
      } finally {
        setBusy(false);
      }
    },
    [addImage],
  );

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-neutral-900">
          Upload artwork
        </h3>
        <p className="mt-1 text-xs text-neutral-500">
          Drop a logo or image into the print area.
        </p>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) =>
          (e.key === "Enter" || e.key === " ") && inputRef.current?.click()
        }
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-8 text-center transition",
          dragging
            ? "border-neutral-900 bg-neutral-100"
            : "border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50",
        )}
      >
        <UploadCloud
          className={cn(
            "h-8 w-8",
            dragging ? "text-neutral-900" : "text-neutral-400",
          )}
        />
        <div className="text-sm font-medium text-neutral-700">
          {busy ? "Processing…" : "Click or drop an image"}
        </div>
        <div className="text-xs text-neutral-400">PNG · JPG · WEBP · SVG</div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {error && (
        <div className="flex items-start gap-2 bg-red-50 p-3 text-xs text-red-600">
          <ImageOff className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
