"use client";

import { Loader2 } from "lucide-react";

/**
 * Centered loading indicator for screens that fetch before they can render.
 * Keeps API-backed pages (bag, checkout, sign-in) from flashing blank while
 * their first request is in flight.
 */
export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="anim-fade-up flex min-h-[40vh] flex-col items-center justify-center gap-3 py-20 text-neutral-500"
    >
      <Loader2 aria-hidden className="h-7 w-7 animate-spin" />
      <span className="meta text-neutral-400">{label}</span>
    </div>
  );
}
