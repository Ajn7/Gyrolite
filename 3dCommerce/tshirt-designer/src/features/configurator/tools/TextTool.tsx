"use client";

import { Type } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useDesignerStore } from "../store/designerStore";

/** Entry point for adding text layers. Editing happens in ObjectProperties. */
export function TextTool() {
  const addText = useDesignerStore((s) => s.addText);
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-neutral-900">Add text</h3>
        <p className="mt-1 text-xs text-neutral-500">
          Create a text layer, then style it with fonts and colours.
        </p>
      </div>
      <Button
        variant="accent"
        className="w-full"
        onClick={() => addText("Your Text")}
      >
        <Type className="h-4 w-4" />
        Add a text layer
      </Button>
      <div className="rounded-lg bg-neutral-50 p-3 text-xs text-neutral-500">
        Tip: select any text layer to change its font, size, colour, alignment,
        spacing and more.
      </div>
    </div>
  );
}
