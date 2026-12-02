// src/components/common/HoverSlideIn.tsx
import { motion, AnimatePresence } from "framer-motion";
import type { ReactNode } from "react";

interface HoverSlideInProps {
  children: ReactNode;
  isHovered: boolean;
  from?: "left" | "right" | "top" | "bottom";
  className?: string;
}

export function HoverSlideIn({
  children,
  isHovered,
  from = "right",
  className,
}: HoverSlideInProps) {
  const variants = {
    hidden: {
      opacity: 0,
      scale: 0.85,
      x: from === "left" ? -12 : from === "right" ? 12 : 0,
      y: from === "top" ? -12 : from === "bottom" ? 12 : 0,
    },
    visible: {
      opacity: 1,
      scale: 1,
      x: 0,
      y: 0,
    },
  };

  return (
    <AnimatePresence>
      {isHovered && (
        <motion.div
          initial="hidden"
          animate="visible"
          exit="hidden"
          variants={variants}
          transition={{ type: "spring", stiffness: 350, damping: 25 }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
