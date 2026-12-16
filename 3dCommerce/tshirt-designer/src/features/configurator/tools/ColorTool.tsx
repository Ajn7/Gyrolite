"use client";

import { Check } from "lucide-react";
import { useDesignerStore } from "../store/designerStore";
import { cn } from "@/lib/utils";

/** Shirt fabric colour picker. Only the base material changes; art is kept. */
export function ColorTool() {
  const product = useDesignerStore((s) => s.product);
  const shirtColor = useDesignerStore((s) => s.shirtColor);
  const setShirtColor = useDesignerStore((s) => s.setShirtColor);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-neutral-900">Shirt colour</h3>
        <p className="mt-1 text-xs text-neutral-500">
          Fabric shading and your artwork are preserved.
        </p>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {product.availableColors.map((c) => {
          const active = c.hex.toLowerCase() === shirtColor.toLowerCase();
          return (
            <button
              key={c.hex}
              onClick={() => setShirtColor(c.hex)}
              title={c.name}
              aria-label={c.name}
              aria-pressed={active}
              className={cn(
                "group relative aspect-square rounded-full ring-1 ring-inset ring-black/10 transition",
                active
                  ? "ring-2 ring-indigo-500 ring-offset-2"
                  : "hover:scale-105",
              )}
              style={{ backgroundColor: c.hex }}
            >
              {active && (
                <Check
                  className="absolute inset-0 m-auto h-4 w-4"
                  style={{
                    color: isLight(c.hex) ? "#111" : "#fff",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-neutral-200 p-3">
        <label
          className="h-9 w-9 shrink-0 cursor-pointer rounded-full ring-1 ring-black/10"
          style={{ backgroundColor: shirtColor }}
        >
          <input
            type="color"
            value={shirtColor}
            onChange={(e) => setShirtColor(e.target.value)}
            className="h-full w-full cursor-pointer opacity-0"
          />
        </label>
        <div className="text-xs">
          <div className="font-medium text-neutral-800">Custom colour</div>
          <div className="uppercase text-neutral-400">{shirtColor}</div>
        </div>
      </div>
    </div>
  );
}

function isLight(hex: string) {
  const c = hex.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}
