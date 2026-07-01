"use client";

import { motion } from "framer-motion";
import { Search, BarChart3, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { DashboardMockup } from "@/components/auth/showcase/dashboard-mockup";
import { FloatingMetricCard } from "@/components/auth/showcase/floating-metric-card";
import { ScoreRing } from "@/components/auth/showcase/score-ring";
import { Sparkline } from "@/components/auth/showcase/sparkline";

const keywords = [
  { term: "cybersecurity trends", rank: "#1" },
  { term: "future of cybersecurity", rank: "#2" },
  { term: "cybersecurity 2026", rank: "#3" },
];

export function ProductShowcase() {
  return (
    <div className="relative flex h-full flex-col justify-center">
      {/* Headline */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="relative z-10 max-w-md"
      >
        <h2 className="text-3xl font-bold leading-[1.15] tracking-tight text-white xl:text-4xl">
          Create Blogs.
          <br />
          <span className="bg-gradient-to-r from-fuchsia-300 via-violet-200 to-white bg-clip-text text-transparent">
            Rank Higher.
          </span>
          <br />
          Publish Faster.
        </h2>
        <p className="mt-4 max-w-sm text-[0.95rem] leading-relaxed text-white/70">
          Generate SEO-optimized blogs, drive organic traffic, and publish
          directly to WordPress, Webflow, Shopify, Ghost, and Wix.
        </p>
      </motion.div>

      {/* Mockup + floating cards stage */}
      <div className="relative mt-10 w-full">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.25, ease: "easeOut" }}
          className="relative z-0"
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          >
            <DashboardMockup />
          </motion.div>
        </motion.div>

        {/* Card 1 — SEO Score */}
        <FloatingMetricCard
          className="-left-4 top-16 z-20 sm:-left-6"
          delay={0.6}
          duration={6}
        >
          <div className="flex items-center gap-3">
            <ScoreRing value={92} />
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                SEO Score
              </p>
              <p className="text-lg font-bold leading-none text-foreground">
                92
              </p>
              <p className="text-[11px] font-semibold text-emerald-600">
                Excellent
              </p>
            </div>
          </div>
        </FloatingMetricCard>

        {/* Card 2 — Analytics */}
        <FloatingMetricCard
          className="-right-3 top-4 z-20 sm:-right-8"
          delay={0.8}
          duration={7}
        >
          <div className="w-36">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <BarChart3 className="h-3.5 w-3.5 text-brand-500" />
                Analytics
              </div>
              <span className="flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600">
                <ArrowUpRight className="h-3 w-3" />
                28%
              </span>
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">Traffic</p>
            <p className="text-xl font-bold leading-none text-foreground">
              18.4K
            </p>
            <Sparkline className="mt-2 h-8 w-full" />
          </div>
        </FloatingMetricCard>

        {/* Card 3 — Keyword Rankings */}
        <FloatingMetricCard
          className="-left-2 bottom-8 z-20 sm:-left-10"
          delay={1}
          duration={6.5}
        >
          <div className="w-44">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Search className="h-3.5 w-3.5 text-brand-500" />
              Keyword Rankings
            </div>
            <ul className="space-y-1.5">
              {keywords.map((k) => (
                <li
                  key={k.term}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate text-[11px] text-foreground/80">
                    {k.term}
                  </span>
                  <span className="shrink-0 rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">
                    {k.rank}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </FloatingMetricCard>

        {/* Card 4 — Publishing */}
        <FloatingMetricCard
          className="-right-2 bottom-16 z-20 sm:-right-6"
          delay={1.2}
          duration={7.5}
        >
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#21759b]/10">
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#21759b]">
                <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-8.5 10a8.46 8.46 0 0 1 .74-3.47l4.08 11.18A8.5 8.5 0 0 1 3.5 12Zm8.5 8.5c-.83 0-1.64-.12-2.4-.34l2.55-7.4 2.6 7.15.06.13A8.47 8.47 0 0 1 12 20.5Zm1.17-12.5c.51-.03.97-.08.97-.08.46-.06.4-.73-.05-.71 0 0-1.37.11-2.26.11-.83 0-2.23-.11-2.23-.11-.46-.02-.51.68-.06.71 0 0 .43.05.89.08l1.32 3.62-1.86 5.57-3.09-9.19c.51-.03.97-.08.97-.08.46-.06.4-.73-.05-.71 0 0-1.37.11-2.26.11l-.54-.01A8.5 8.5 0 0 1 13.6 3.7l-.13.01c-.45.06-.4.74.06.71Zm1.96 11.97 2.6-7.52c.49-1.22.65-2.19.65-3.06 0-.31-.02-.6-.06-.87a8.5 8.5 0 0 1-3.19 11.45Z" />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-foreground">
                WordPress
              </p>
              <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                <CheckCircle2 className="h-3 w-3" />
                Connected
              </p>
            </div>
          </div>
        </FloatingMetricCard>
      </div>
    </div>
  );
}
