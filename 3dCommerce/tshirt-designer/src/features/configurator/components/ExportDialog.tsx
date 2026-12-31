"use client";

import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAction } from "@/lib/useAction";
import { downloadDataUrl } from "../engine/ExportEngine";

interface ExportDialogProps {
  images: { front: string | null; back: string | null };
  projectName: string;
  onClose: () => void;
}

/** Preview + download of clean front/back render images. */
export function ExportDialog({
  images,
  projectName,
  onClose,
}: ExportDialogProps) {
  const slug = projectName.trim().replace(/\s+/g, "-").toLowerCase() || "design";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/70 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl border border-neutral-900 bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-neutral-900">
              Export previews
            </h2>
            <p className="text-sm text-neutral-500">
              Clean, high-quality render images of your design.
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center text-neutral-500 hover:bg-neutral-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4">
          {(["front", "back"] as const).map((side) => (
            <div key={side} className="space-y-2">
              <div className="aspect-square overflow-hidden border border-neutral-200 bg-neutral-50">
                {images[side] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={images[side]!}
                    alt={`${side} preview`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                    Not available
                  </div>
                )}
              </div>
              <DownloadButton
                side={side}
                dataUrl={images[side]}
                fileName={`${slug}-${side}.png`}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Download button that flashes a success tick once the file is saved. */
function DownloadButton({
  side,
  dataUrl,
  fileName,
}: {
  side: "front" | "back";
  dataUrl: string | null;
  fileName: string;
}) {
  const download = useAction(() => {
    if (!dataUrl) throw new Error("No image");
    downloadDataUrl(dataUrl, fileName);
  });
  return (
    <Button
      variant="outline"
      size="sm"
      className="w-full"
      disabled={!dataUrl}
      status={download.status === "idle" ? undefined : download.status}
      onClick={() => void download.run()}
    >
      {download.status === "idle" && <Download className="h-4 w-4" />}
      Download {side}
    </Button>
  );
}
