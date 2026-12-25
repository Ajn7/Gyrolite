"use client";

import { cn } from "@/lib/utils";

/** A labelled form row used throughout the properties panel. */
export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-500">
        {label}
      </span>
      {children}
    </label>
  );
}

export function TextInput(
  props: React.InputHTMLAttributes<HTMLInputElement>,
) {
  return (
    <input
      {...props}
      className={cn(
        "h-9 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-800 outline-none transition focus:border-neutral-900",
        props.className,
      )}
    />
  );
}

export function TextArea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full resize-none border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-800 outline-none transition focus:border-neutral-900",
        props.className,
      )}
    />
  );
}

export function Select(
  props: React.SelectHTMLAttributes<HTMLSelectElement>,
) {
  return (
    <select
      {...props}
      className={cn(
        "h-9 w-full border border-neutral-300 bg-white px-2.5 text-sm text-neutral-800 outline-none transition focus:border-neutral-900",
        props.className,
      )}
    />
  );
}

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  onCommit?: () => void;
}

/** Range slider that fires a commit callback on release (for history). */
export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  onCommit,
}: SliderProps) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      onPointerUp={onCommit}
      onKeyUp={onCommit}
      className="h-px w-full cursor-pointer appearance-none bg-neutral-300 accent-neutral-900"
    />
  );
}
