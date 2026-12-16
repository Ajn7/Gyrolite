"use client";

import { useEffect } from "react";
import { useDesignerStore } from "../store/designerStore";
import { fabricController } from "../store/controllerSingleton";

/** True when focus is in a field where typing should not trigger shortcuts. */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

/** Global editor keyboard shortcuts (desktop). */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const store = useDesignerStore.getState();
      const mod = e.metaKey || e.ctrlKey;

      // Undo / redo work even mid-typing is undesirable — but they must not
      // fire while editing a text field.
      if (mod && e.key.toLowerCase() === "z") {
        if (isTyping(e.target)) return;
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y") {
        if (isTyping(e.target)) return;
        e.preventDefault();
        store.redo();
        return;
      }

      if (isTyping(e.target)) return;

      if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        void store.duplicateSelected();
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        if (store.selectedObjectId) {
          e.preventDefault();
          store.deleteSelected();
        }
        return;
      }

      if (e.key === "Escape") {
        fabricController.clearSelection();
        store.setSelectedObjectId(null);
        return;
      }

      // Arrow-key nudging of the selected object.
      const step = e.shiftKey ? 10 : 1;
      const nudges: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      if (nudges[e.key] && store.selectedObjectId) {
        e.preventDefault();
        const [dx, dy] = nudges[e.key];
        fabricController.nudge(dx, dy);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
