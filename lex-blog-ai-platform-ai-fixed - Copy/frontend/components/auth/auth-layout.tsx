"use client";

import { motion } from "framer-motion";
import { Logo } from "@/components/auth/brand/logo";

/**
 * Premium two-column auth shell.
 *  - Desktop: 45% form / 55% showcase inside one large rounded card.
 *  - Tablet / mobile: stacks to a single column, form first.
 */
export function AuthLayout({
  form,
  showcase,
}: {
  form: React.ReactNode;
  showcase: React.ReactNode;
}) {
  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-background">
      {/* Ambient page background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 top-0 h-[28rem] w-[28rem] rounded-full bg-brand-200/40 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[26rem] w-[26rem] rounded-full bg-fuchsia-200/30 blur-3xl" />
      </div>

      <div className="mx-auto flex min-h-screen max-w-7xl items-center justify-center p-4 sm:p-6 lg:p-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="grid w-full overflow-hidden rounded-3xl border border-border bg-card shadow-card lg:grid-cols-[45fr_55fr]"
        >
          {/* LEFT — Form */}
          <div className="flex flex-col px-6 py-8 sm:px-10 sm:py-10 lg:px-12">
            <Logo className="mb-8" />
            <div className="flex flex-1 flex-col justify-center">
              <div className="mx-auto w-full max-w-sm">{form}</div>
            </div>
          </div>

          {/* RIGHT — Showcase (animated gradient) */}
          <div className="relative hidden overflow-hidden bg-brand-900 lg:block">
            <AnimatedGradient />
            <div className="relative h-full px-10 py-12 xl:px-14">
              {showcase}
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}

function AnimatedGradient() {
  return (
    <>
      {/* Panning brand gradient */}
      <div
        className="absolute inset-0 animate-gradient-pan bg-gradient-to-br from-brand-700 via-brand-600 to-fuchsia-700"
        style={{ backgroundSize: "200% 200%" }}
      />
      {/* Soft glow blobs */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.7, 0.5] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-fuchsia-400/40 blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.6, 0.4] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute -bottom-20 left-1/4 h-72 w-72 rounded-full bg-violet-300/30 blur-3xl"
      />
      {/* Subtle grid texture */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
    </>
  );
}
