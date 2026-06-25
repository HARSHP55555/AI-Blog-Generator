"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Glassy floating card shell used for the product metrics that hover
 * over the dashboard mockup. Handles entrance + idle float animation.
 */
export function FloatingMetricCard({
  className,
  children,
  delay = 0,
  floatRange = 10,
  duration = 6,
}: {
  className?: string;
  children: React.ReactNode;
  delay?: number;
  floatRange?: number;
  duration?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay, duration: 0.6, ease: "easeOut" }}
      className={cn("absolute", className)}
    >
      <motion.div
        animate={{ y: [0, -floatRange, 0] }}
        transition={{
          duration,
          repeat: Infinity,
          ease: "easeInOut",
          delay,
        }}
        whileHover={{ scale: 1.04, transition: { duration: 0.2 } }}
        className="rounded-2xl border border-white/60 bg-white/80 p-3.5 shadow-float backdrop-blur-md"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
