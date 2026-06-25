"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  BarChart3,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { ScoreRing } from "@/components/auth/showcase/score-ring";
import { Sparkline } from "@/components/auth/showcase/sparkline";
import { cn } from "@/lib/utils";

const keywords = [
  { term: "cybersecurity trends", rank: "#1" },
  { term: "future of cybersecurity", rank: "#2" },
  { term: "cybersecurity 2026", rank: "#3" },
];

/**
 * Tablet / mobile showcase. Renders below the form when the two-column
 * layout collapses. Floating cards become a static grid; on mobile the
 * metric grid is collapsible to keep the form front-and-center.
 */
export function MobileShowcase() {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="relative mt-4 overflow-hidden rounded-3xl border border-border bg-brand-900 text-white shadow-card lg:hidden">
      {/* Gradient backdrop */}
      <div
        className="absolute inset-0 animate-gradient-pan bg-gradient-to-br from-brand-700 via-brand-600 to-fuchsia-700"
        style={{ backgroundSize: "200% 200%" }}
      />
      <div className="relative px-6 py-7 sm:px-8 sm:py-9">
        <div className="flex items-center gap-2 text-xs font-medium text-white/70">
          <Sparkles className="h-3.5 w-3.5" />
          Why teams choose LexBlog AI
        </div>
        <h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
          Create Blogs.{" "}
          <span className="bg-gradient-to-r from-fuchsia-300 to-white bg-clip-text text-transparent">
            Rank Higher.
          </span>{" "}
          Publish Faster.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
          Generate SEO-optimized blogs, drive organic traffic, and publish
          directly to WordPress, Webflow, Shopify, Ghost, and Wix.
        </p>

        {/* Mobile (<sm): collapsible product preview, keeps the form primary. */}
        <div className="sm:hidden">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="mt-5 flex w-full items-center justify-between rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold backdrop-blur-sm transition-colors hover:bg-white/15"
            aria-expanded={open}
          >
            {open ? "Hide product preview" : "See product preview"}
            <ChevronDown
              className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
            />
          </button>

          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <MetricGrid />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Tablet (sm..lg): metrics always visible */}
        <div className="hidden sm:block">
          <MetricGrid />
        </div>
      </div>
    </div>
  );
}

function MetricGrid() {
  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      {/* SEO */}
      <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <ScoreRing value={92} size={44} stroke={5} />
          <div>
            <p className="text-[11px] text-white/70">SEO Score</p>
            <p className="text-[11px] font-semibold text-emerald-300">
              Excellent
            </p>
          </div>
        </div>
      </div>

      {/* Analytics */}
      <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
        <div className="flex items-center justify-between text-[11px] text-white/70">
          <span className="flex items-center gap-1">
            <BarChart3 className="h-3.5 w-3.5" /> Traffic
          </span>
          <span className="flex items-center gap-0.5 font-semibold text-emerald-300">
            <ArrowUpRight className="h-3 w-3" /> 28%
          </span>
        </div>
        <p className="text-lg font-bold leading-tight">18.4K</p>
        <Sparkline className="mt-1 h-6 w-full" />
      </div>

      {/* Keywords */}
      <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] text-white/70">
          <Search className="h-3.5 w-3.5" /> Keyword Rankings
        </div>
        <ul className="space-y-1.5">
          {keywords.map((k) => (
            <li key={k.term} className="flex items-center justify-between gap-2">
              <span className="truncate text-[11px] text-white/85">
                {k.term}
              </span>
              <span className="shrink-0 rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
                {k.rank}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Publishing */}
      <div className="flex items-center rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-white/15">
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white">
              <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-8.5 10a8.46 8.46 0 0 1 .74-3.47l4.08 11.18A8.5 8.5 0 0 1 3.5 12Zm8.5 8.5c-.83 0-1.64-.12-2.4-.34l2.55-7.4 2.6 7.15.06.13A8.47 8.47 0 0 1 12 20.5Zm1.17-12.5c.51-.03.97-.08.97-.08.46-.06.4-.73-.05-.71 0 0-1.37.11-2.26.11-.83 0-2.23-.11-2.23-.11-.46-.02-.51.68-.06.71 0 0 .43.05.89.08l1.32 3.62-1.86 5.57-3.09-9.19c.51-.03.97-.08.97-.08.46-.06.4-.73-.05-.71 0 0-1.37.11-2.26.11l-.54-.01A8.5 8.5 0 0 1 13.6 3.7l-.13.01c-.45.06-.4.74.06.71Zm1.96 11.97 2.6-7.52c.49-1.22.65-2.19.65-3.06 0-.31-.02-.6-.06-.87a8.5 8.5 0 0 1-3.19 11.45Z" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-semibold">WordPress</p>
            <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> Connected
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
