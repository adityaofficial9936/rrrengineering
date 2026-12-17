"use client";
import { motion, useReducedMotion } from "framer-motion";
export default function Template({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { y: 6, opacity: 0.85 }}
      animate={{ y: 0, opacity: 1 }}
    >
      {children}
    </motion.div>
  );
}
