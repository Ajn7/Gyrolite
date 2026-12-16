"use client";

import { useState } from "react";
import type * as fabric from "fabric";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  FlipHorizontal,
  FlipVertical,
  Italic,
  Link2,
  Link2Off,
  MoveDown,
  MoveUp,
  Trash2,
  Underline,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Select, Slider, TextArea } from "@/components/ui/controls";
import { DESIGN_FONTS, ensureFontLoaded } from "../config/fonts";
import { fabricController } from "../store/controllerSingleton";
import { useDesignerStore } from "../store/designerStore";
import { cn } from "@/lib/utils";

type FObj = fabric.FabricObject & Record<string, unknown>;

export function ObjectProperties() {
  // objectVersion forces a re-read of the live fabric object after any change.
  useDesignerStore((s) => s.objectVersion);
  const updateObject = useDesignerStore((s) => s.updateObject);
  const pushHistory = useDesignerStore((s) => s.pushHistory);
  const deleteSelected = useDesignerStore((s) => s.deleteSelected);
  const duplicateSelected = useDesignerStore((s) => s.duplicateSelected);

  const obj = fabricController.getActiveObject() as FObj | null;
  const [lockAspect, setLockAspect] = useState(true);

  if (!obj) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-200 p-6 text-center text-xs text-neutral-400">
        Select an object on the shirt to edit it.
      </div>
    );
  }

  const isText = (obj as { layerKind?: string }).layerKind === "text";
  const set = (props: Record<string, unknown>, checkpoint = true) =>
    updateObject(props, checkpoint);

  const scaledW = Math.round(obj.getScaledWidth());
  const scaledH = Math.round(obj.getScaledHeight());

  const setWidth = (w: number) => {
    const scaleX = w / (obj.width as number);
    if (lockAspect) set({ scaleX, scaleY: scaleX }, false);
    else set({ scaleX }, false);
  };
  const setHeight = (h: number) => {
    const scaleY = h / (obj.height as number);
    if (lockAspect) set({ scaleX: scaleY, scaleY }, false);
    else set({ scaleY }, false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neutral-900">
          {isText ? "Text" : "Image"} properties
        </h3>
        <div className="flex gap-1">
          <Button
            size="iconSm"
            variant="ghost"
            title="Duplicate"
            onClick={() => void duplicateSelected()}
          >
            <Copy className="h-4 w-4" />
          </Button>
          <Button
            size="iconSm"
            variant="ghost"
            title="Delete"
            onClick={deleteSelected}
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      </div>

      {isText && <TextControls obj={obj} set={set} pushHistory={pushHistory} />}

      {/* Size */}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Width">
          <NumberInput value={scaledW} onChange={setWidth} onCommit={pushHistory} />
        </Field>
        <Field label="Height">
          <NumberInput value={scaledH} onChange={setHeight} onCommit={pushHistory} />
        </Field>
      </div>

      <button
        onClick={() => setLockAspect((v) => !v)}
        className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-800"
      >
        {lockAspect ? (
          <Link2 className="h-3.5 w-3.5 text-indigo-500" />
        ) : (
          <Link2Off className="h-3.5 w-3.5" />
        )}
        {lockAspect ? "Aspect ratio locked" : "Aspect ratio unlocked"}
      </button>

      {/* Position */}
      <div className="grid grid-cols-2 gap-3">
        <Field label="X">
          <NumberInput
            value={Math.round((obj.left as number) ?? 0)}
            onChange={(v) => set({ left: v }, false)}
            onCommit={pushHistory}
          />
        </Field>
        <Field label="Y">
          <NumberInput
            value={Math.round((obj.top as number) ?? 0)}
            onChange={(v) => set({ top: v }, false)}
            onCommit={pushHistory}
          />
        </Field>
      </div>

      {/* Rotation */}
      <Field label={`Rotation · ${Math.round((obj.angle as number) ?? 0)}°`}>
        <Slider
          min={0}
          max={360}
          value={Math.round((obj.angle as number) ?? 0)}
          onChange={(v) => set({ angle: v }, false)}
          onCommit={pushHistory}
        />
      </Field>

      {/* Opacity */}
      <Field
        label={`Opacity · ${Math.round(((obj.opacity as number) ?? 1) * 100)}%`}
      >
        <Slider
          min={0}
          max={100}
          value={Math.round(((obj.opacity as number) ?? 1) * 100)}
          onChange={(v) => set({ opacity: v / 100 }, false)}
          onCommit={pushHistory}
        />
      </Field>

      {/* Align + order */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-neutral-500">
          Arrange
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          <ToolBtn title="Center horizontally" onClick={() => fabricAction("centerHorizontally")}>
            <FlipHorizontal className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn title="Center vertically" onClick={() => fabricAction("centerVertically")}>
            <FlipVertical className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn title="Bring forward" onClick={() => fabricAction("bringForward")}>
            <MoveUp className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn title="Send backward" onClick={() => fabricAction("sendBackward")}>
            <MoveDown className="h-4 w-4" />
          </ToolBtn>
        </div>
      </div>
    </div>
  );
}

function fabricAction(
  method:
    | "centerHorizontally"
    | "centerVertically"
    | "bringForward"
    | "sendBackward",
) {
  fabricController[method]();
  useDesignerStore.getState().refreshLayers();
  useDesignerStore.getState().bumpObject();
}

function TextControls({
  obj,
  set,
  pushHistory,
}: {
  obj: FObj;
  set: (props: Record<string, unknown>, checkpoint?: boolean) => void;
  pushHistory: () => void;
}) {
  const align = (obj.textAlign as string) ?? "center";
  return (
    <div className="space-y-4">
      <Field label="Text">
        <TextArea
          rows={2}
          value={(obj.text as string) ?? ""}
          onChange={(e) => set({ text: e.target.value }, false)}
          onBlur={pushHistory}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Font">
          <Select
            value={(obj.fontFamily as string) ?? "Inter"}
            onChange={async (e) => {
              const family = e.target.value;
              await ensureFontLoaded(family);
              set({ fontFamily: family });
            }}
          >
            {DESIGN_FONTS.map((f) => (
              <option key={f} value={f} style={{ fontFamily: f }}>
                {f}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Colour">
          <div className="flex h-9 items-center gap-2 rounded-lg border border-neutral-200 px-2">
            <input
              type="color"
              value={(obj.fill as string) ?? "#111111"}
              onChange={(e) => set({ fill: e.target.value }, false)}
              onBlur={pushHistory}
              className="h-6 w-6 cursor-pointer rounded"
            />
            <span className="text-xs uppercase text-neutral-500">
              {(obj.fill as string) ?? "#111111"}
            </span>
          </div>
        </Field>
      </div>

      <Field label={`Font size · ${Math.round((obj.fontSize as number) ?? 40)}`}>
        <Slider
          min={8}
          max={200}
          value={Math.round((obj.fontSize as number) ?? 40)}
          onChange={(v) => set({ fontSize: v }, false)}
          onCommit={pushHistory}
        />
      </Field>

      <div className="flex gap-1.5">
        <ToggleBtn
          active={(obj.fontWeight as string) === "bold"}
          title="Bold"
          onClick={() =>
            set({
              fontWeight:
                (obj.fontWeight as string) === "bold" ? "normal" : "bold",
            })
          }
        >
          <Bold className="h-4 w-4" />
        </ToggleBtn>
        <ToggleBtn
          active={(obj.fontStyle as string) === "italic"}
          title="Italic"
          onClick={() =>
            set({
              fontStyle:
                (obj.fontStyle as string) === "italic" ? "normal" : "italic",
            })
          }
        >
          <Italic className="h-4 w-4" />
        </ToggleBtn>
        <ToggleBtn
          active={!!obj.underline}
          title="Underline"
          onClick={() => set({ underline: !obj.underline })}
        >
          <Underline className="h-4 w-4" />
        </ToggleBtn>
        <div className="mx-1 w-px bg-neutral-200" />
        {(["left", "center", "right"] as const).map((a) => (
          <ToggleBtn
            key={a}
            active={align === a}
            title={`Align ${a}`}
            onClick={() => set({ textAlign: a })}
          >
            {a === "left" ? (
              <AlignLeft className="h-4 w-4" />
            ) : a === "center" ? (
              <AlignCenter className="h-4 w-4" />
            ) : (
              <AlignRight className="h-4 w-4" />
            )}
          </ToggleBtn>
        ))}
      </div>

      <Field
        label={`Letter spacing · ${Math.round((obj.charSpacing as number) ?? 0)}`}
      >
        <Slider
          min={-100}
          max={800}
          value={Math.round((obj.charSpacing as number) ?? 0)}
          onChange={(v) => set({ charSpacing: v }, false)}
          onCommit={pushHistory}
        />
      </Field>

      <Field
        label={`Line height · ${((obj.lineHeight as number) ?? 1.16).toFixed(2)}`}
      >
        <Slider
          min={0.5}
          max={2.5}
          step={0.01}
          value={(obj.lineHeight as number) ?? 1.16}
          onChange={(v) => set({ lineHeight: v }, false)}
          onCommit={pushHistory}
        />
      </Field>
    </div>
  );
}

function NumberInput({
  value,
  onChange,
  onCommit,
}: {
  value: number;
  onChange: (v: number) => void;
  onCommit?: () => void;
}) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      onBlur={onCommit}
      className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm text-neutral-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
    />
  );
}

function ToolBtn({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex h-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
    >
      {children}
    </button>
  );
}

function ToggleBtn({
  active,
  title,
  onClick,
  children,
}: {
  active: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      title={title}
      aria-label={title}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-lg border transition",
        active
          ? "border-indigo-400 bg-indigo-50 text-indigo-600"
          : "border-neutral-200 text-neutral-600 hover:bg-neutral-50",
      )}
    >
      {children}
    </button>
  );
}
