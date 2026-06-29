"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 active:scale-[0.985]";

const variants = {
  primary:
    "text-white bg-gradient-to-r from-brand-500 via-brand-600 to-brand-700 shadow-glow hover:shadow-[0_10px_36px_-8px_rgba(124,58,237,0.6)] hover:brightness-[1.06]",
  outline:
    "border border-border bg-white text-foreground hover:bg-secondary hover:border-brand-200",
  ghost: "text-muted-foreground hover:text-foreground hover:bg-secondary",
} as const;

const sizes = {
  default: "h-11 px-5",
  lg: "h-12 px-6 text-[0.95rem]",
  icon: "h-10 w-10",
} as const;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  )
);
Button.displayName = "Button";
