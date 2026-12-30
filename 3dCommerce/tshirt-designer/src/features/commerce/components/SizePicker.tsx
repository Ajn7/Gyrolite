"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

/** Sizes the backend accepts (see public.change_cart). */
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

/**
 * Garment measurements in inches (chest / length). Placeholder values for the
 * oversized cut until the printer confirms the real spec sheet.
 */
const SIZE_CHART: Record<Size, [number, number]> = {
  XS: [40, 27],
  S: [42, 28],
  M: [44, 29],
  L: [46, 30],
  XL: [48, 31],
  XXL: [50, 32],
};

export interface SizePickerProps {
  onAdd: (size: Size) => void;
}

export function SizePicker({ onAdd }: SizePickerProps) {
  const [size, setSize] = useState<Size | null>(null);
  const [error, setError] = useState("");

  const add = () => {
    if (!size) {
      setError("Select a size");
      return;
    }
    setError("");
    onAdd(size);
  };

  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="meta text-neutral-500">Size</legend>
        <div className="mt-2 grid grid-cols-6 gap-1">
          {SIZES.map((s) => (
            <label
              key={s}
              className={`flex h-10 cursor-pointer items-center justify-center border text-sm font-semibold ${
                size === s
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-300 hover:border-neutral-900"
              }`}
            >
              <input
                type="radio"
                name="size"
                value={s}
                className="sr-only"
                checked={size === s}
                onChange={() => setSize(s)}
              />
              {s}
            </label>
          ))}
        </div>
      </fieldset>
      <details className="text-sm">
        <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Size chart
        </summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead className="text-neutral-500">
            <tr>
              <th className="py-1 font-medium">Size</th>
              <th className="py-1 font-medium">Chest (in)</th>
              <th className="py-1 font-medium">Length (in)</th>
            </tr>
          </thead>
          <tbody>
            {SIZES.map((s) => (
              <tr key={s} className="border-t border-neutral-100">
                <td className="py-1 font-semibold">{s}</td>
                <td className="py-1">{SIZE_CHART[s][0]}</td>
                <td className="py-1">{SIZE_CHART[s][1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <Button size="lg" className="w-full" onClick={add}>
        Add to bag
      </Button>
    </div>
  );
}
