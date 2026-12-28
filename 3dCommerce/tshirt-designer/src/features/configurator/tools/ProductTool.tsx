"use client";

import { Shirt, Check } from "lucide-react";
import { PRODUCTS } from "../config/products";
import { useDesignerStore } from "../store/designerStore";
import { cn } from "@/lib/utils";

/** Product selector. Architecturally supports many garments; Phase 1 ships one. */
export function ProductTool() {
  const size = useDesignerStore((s) => s.size);
  const product = useDesignerStore((s) => s.product);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-neutral-900">Product</h3>
        <p className="mt-1 text-xs text-neutral-500">
          Choose the garment to customise.
        </p>
      </div>
      <div className="space-y-2">
        {PRODUCTS.map((p) => {
          const active = p.id === product.id;
          return (
            <div
              key={p.id}
              className={cn(
                "flex items-center gap-3 border p-3 transition",
                active
                  ? "border-neutral-900 bg-neutral-100/60"
                  : "border-neutral-200",
              )}
            >
              <div className="flex h-11 w-11 items-center justify-center bg-neutral-900 text-white">
                <Shirt className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-neutral-900">
                  {p.name}
                </div>
                <div className="text-xs text-neutral-500">
                  Front &amp; back printing
                </div>
              </div>
              {active && <Check className="h-4 w-4 text-neutral-900" />}
            </div>
          );
        })}
      </div>
      <label className="block text-sm">Size
        <select className="mt-2 block w-full border p-2" value={size ?? ""} onChange={event => {
          useDesignerStore.setState({ size: event.target.value || null, isDirty: true });
          useDesignerStore.getState().pushHistory();
        }}>
          <option value="">Choose a size</option>
          {["XS","S","M","L","XL","XXL"].map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
    </div>
  );
}
