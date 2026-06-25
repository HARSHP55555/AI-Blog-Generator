"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type AuthMode = "login" | "signup";

export function AuthToggle({
  mode,
  onChange,
}: {
  mode: AuthMode;
  onChange: (m: AuthMode) => void;
}) {
  const tabs: { id: AuthMode; label: string }[] = [
    { id: "login", label: "Login" },
    { id: "signup", label: "Sign Up" },
  ];

  return (
    <div className="relative grid grid-cols-2 gap-1 rounded-2xl border border-border bg-secondary/60 p-1">
      {tabs.map((t) => {
        const active = mode === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={cn(
              "relative z-10 h-10 rounded-xl text-sm font-semibold transition-colors duration-200",
              active ? "text-white" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId="auth-tab-pill"
                className="absolute inset-0 -z-10 rounded-xl bg-gradient-brand shadow-glow"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
