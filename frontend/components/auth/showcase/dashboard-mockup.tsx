"use client";

import { motion } from "framer-motion";
import {
  Feather,
  LayoutDashboard,
  PenLine,
  Search,
  BarChart3,
  Send,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Sparkline } from "@/components/auth/showcase/sparkline";

const nav = [
  { icon: LayoutDashboard, label: "Dashboard", active: false },
  { icon: PenLine, label: "AI Writer", active: true },
  { icon: Search, label: "Keywords", active: false },
  { icon: BarChart3, label: "Analytics", active: false },
  { icon: Send, label: "Publishing", active: false },
];

/**
 * Realistic, self-contained LexBlog AI dashboard preview rendered with
 * pure markup (no screenshots). Drives the right-hand showcase column.
 */
export function DashboardMockup() {
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-white/70 bg-white shadow-card">
      {/* Window chrome */}
      <div className="flex items-center gap-2 border-b border-border bg-secondary/50 px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <div className="ml-3 flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[11px] text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          app.lexblog.ai
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden w-40 shrink-0 border-r border-border p-3 sm:block">
          <div className="mb-4 flex items-center gap-2 px-1">
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-brand">
              <Feather className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-[13px] font-bold">LexBlog</span>
          </div>
          <nav className="space-y-1">
            {nav.map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-medium ${
                  item.active
                    ? "bg-brand-50 text-brand-700"
                    : "text-muted-foreground"
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </div>
            ))}
          </nav>
        </aside>

        {/* Main panel */}
        <div className="min-w-0 flex-1 p-4">
          {/* AI Writer header */}
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-[13px] font-bold text-foreground">
                AI Writer
              </p>
              <p className="text-[11px] text-muted-foreground">
                Draft · Cybersecurity Trends 2026
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg bg-gradient-brand px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-glow">
              <Sparkles className="h-3 w-3" />
              Generate
            </div>
          </div>

          {/* Generated content lines */}
          <div className="space-y-2 rounded-xl border border-border bg-secondary/30 p-3">
            <div className="h-2.5 w-3/4 rounded-full bg-brand-200" />
            <div className="space-y-1.5">
              {["w-full", "w-[92%]", "w-[97%]", "w-[78%]"].map((w, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0.4, width: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8 + i * 0.15, duration: 0.5 }}
                  className={`h-2 rounded-full bg-muted ${w}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5 pt-1 text-[10px] font-medium text-brand-600">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
              AI is writing…
            </div>
          </div>

          {/* Stat row */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-border p-2.5">
              <p className="text-[10px] text-muted-foreground">SEO Score</p>
              <p className="text-base font-bold text-emerald-600">92</p>
              <p className="text-[9px] font-medium text-emerald-600">
                Excellent
              </p>
            </div>
            <div className="rounded-xl border border-border p-2.5">
              <p className="text-[10px] text-muted-foreground">Readability</p>
              <p className="text-base font-bold text-foreground">A+</p>
              <p className="text-[9px] font-medium text-muted-foreground">
                Grade 8
              </p>
            </div>
            <div className="rounded-xl border border-border p-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] text-muted-foreground">Traffic</p>
                <TrendingUp className="h-3 w-3 text-emerald-500" />
              </div>
              <Sparkline className="mt-1 h-6 w-full" />
            </div>
          </div>

          {/* Keyword chips */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["cybersecurity", "zero-trust", "ransomware", "AI threats"].map(
              (k) => (
                <span
                  key={k}
                  className="rounded-md bg-brand-50 px-2 py-1 text-[10px] font-medium text-brand-700"
                >
                  #{k}
                </span>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
