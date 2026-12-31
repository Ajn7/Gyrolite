"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ButtonStatus } from "@/components/ui/Button";

export interface UseActionOptions {
  /** Milliseconds to hold the success/error state before returning to idle. 0 keeps it. */
  resetMs?: number;
}

export interface Action<A extends unknown[]> {
  status: ButtonStatus;
  loading: boolean;
  error: string | null;
  run: (...args: A) => Promise<void>;
  reset: () => void;
}

/**
 * Drives a button's loading → success/error lifecycle around an async handler.
 * Keeps the last error message and auto-resets to idle after `resetMs`.
 * Safe against updates after unmount.
 */
export function useAction<A extends unknown[]>(
  fn: (...args: A) => unknown | Promise<unknown>,
  { resetMs = 1600 }: UseActionOptions = {},
): Action<A> {
  const [status, setStatus] = useState<ButtonStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const schedule = useCallback(() => {
    if (!resetMs) return;
    timer.current = setTimeout(() => {
      if (alive.current) setStatus("idle");
    }, resetMs);
  }, [resetMs]);

  const run = useCallback(
    async (...args: A) => {
      clearTimeout(timer.current);
      setStatus("loading");
      setError(null);
      try {
        await fn(...args);
        if (!alive.current) return;
        setStatus("success");
        schedule();
      } catch (cause) {
        if (!alive.current) return;
        setError(
          cause instanceof Error ? cause.message : "Something went wrong",
        );
        setStatus("error");
        schedule();
      }
    },
    [fn, schedule],
  );

  const reset = useCallback(() => {
    clearTimeout(timer.current);
    setStatus("idle");
    setError(null);
  }, []);

  return { status, loading: status === "loading", error, run, reset };
}
