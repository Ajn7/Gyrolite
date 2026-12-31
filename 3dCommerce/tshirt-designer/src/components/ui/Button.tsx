"use client";

import { forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Check, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap text-[13px] font-semibold tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40 aria-busy:cursor-progress",
  {
    variants: {
      variant: {
        primary: "bg-neutral-900 text-white hover:bg-neutral-800",
        accent: "bg-black text-white hover:bg-neutral-800",
        outline:
          "border border-neutral-900 bg-white text-neutral-900 hover:bg-neutral-900 hover:text-white",
        ghost: "text-neutral-700 hover:bg-neutral-100",
        danger: "bg-red-600 text-white hover:bg-red-500",
        subtle: "bg-neutral-100 text-neutral-800 hover:bg-neutral-200",
      },
      size: {
        sm: "h-8 px-3",
        md: "h-9 px-4",
        lg: "h-12 px-7 text-sm",
        icon: "h-9 w-9",
        iconSm: "h-8 w-8",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonStatus = "idle" | "loading" | "success" | "error";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Shorthand for status="loading". */
  loading?: boolean;
  /**
   * Visual action state. Renders an aria-hidden spinner / check / cross before
   * the label; the label itself never changes, so the button's accessible name
   * stays stable for both users and tests.
   */
  status?: ButtonStatus;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, loading, status, disabled, children, ...props },
    ref,
  ) => {
    const state: ButtonStatus = status ?? (loading ? "loading" : "idle");
    const busy = state === "loading";
    const iconOnly = size === "icon" || size === "iconSm";
    return (
      <button
        ref={ref}
        data-status={state === "idle" ? undefined : state}
        aria-busy={busy || undefined}
        disabled={disabled || busy}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {state === "loading" && (
          <Loader2 aria-hidden className="h-4 w-4 shrink-0 animate-spin" />
        )}
        {state === "success" && (
          <Check aria-hidden className="h-4 w-4 shrink-0" />
        )}
        {state === "error" && <X aria-hidden className="h-4 w-4 shrink-0" />}
        {/* Icon-only buttons hide their label while a state icon is shown. */}
        {iconOnly && state !== "idle" ? null : children}
      </button>
    );
  },
);
Button.displayName = "Button";
