"use client";

import { motion, AnimatePresence } from "framer-motion";

interface QuickViewBagCounterProps {
  count: number;
}

export default function QuickViewBagCounter({ count }: QuickViewBagCounterProps) {
  return (
    <div className="relative h-[1.15em] w-[1ch] overflow-hidden leading-none tabular-nums font-mono">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={count}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 350, damping: 25, mass: 0.8 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {count}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
