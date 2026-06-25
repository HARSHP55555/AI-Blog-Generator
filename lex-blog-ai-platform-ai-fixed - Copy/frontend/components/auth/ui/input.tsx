"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, trailing, invalid, ...props }, ref) => (
    <div className="relative">
      {icon && (
        <span
          className={cn(
            "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors",
            invalid && "text-destructive"
          )}
        >
          {icon}
        </span>
      )}
      <input
        ref={ref}
        className={cn(
          "h-11 w-full rounded-xl border bg-white text-sm text-foreground placeholder:text-muted-foreground/70",
          "transition-all duration-200 focus:outline-none focus:ring-4",
          icon ? "pl-11" : "pl-4",
          trailing ? "pr-11" : "pr-4",
          invalid
            ? "border-destructive/60 focus:border-destructive focus:ring-destructive/15"
            : "border-input hover:border-brand-200 focus:border-brand-400 focus:ring-brand-500/15",
          className
        )}
        {...props}
      />
      {trailing && (
        <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
          {trailing}
        </span>
      )}
    </div>
  )
);
Input.displayName = "Input";
