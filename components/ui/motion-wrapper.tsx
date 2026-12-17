"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useRef } from "react";

type MarginValue = `${number}${"px" | "%"}`;
type RevealMargin =
  | MarginValue
  | `${MarginValue} ${MarginValue}`
  | `${MarginValue} ${MarginValue} ${MarginValue} ${MarginValue}`;

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  /** IntersectionObserver root margin. Defaults to '-100px'. Use a smaller value for short elements near the page bottom (e.g. footers) that may never reach the default trigger zone. */
  margin?: RevealMargin;
  once?: boolean;
}

export function ScrollReveal({
  children,
  delay = 0,
  duration = 0.5,
  className,
  once = true,
  margin = "-100px",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once, margin });
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      animate={
        prefersReducedMotion || isInView
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: 30 }
      }
      className={className}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
      ref={ref}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration, delay: Math.min(delay, 0.5), ease: [0.2, 0, 0, 1] }
      }
    >
      {children}
    </motion.div>
  );
}

interface StaggerContainerProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function StaggerContainer({
  children,
  className,
  staggerDelay = 0.08,
}: StaggerContainerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      animate={prefersReducedMotion || isInView ? "visible" : "hidden"}
      className={className}
      initial={prefersReducedMotion ? false : "hidden"}
      ref={ref}
      variants={{
        visible: {
          transition: {
            staggerChildren: Math.min(staggerDelay, 0.06),
            delayChildren: 0,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className }: StaggerItemProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 30 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.32, ease: [0.2, 0, 0, 1] },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

interface ScaleInProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function ScaleIn({ children, delay = 0, className }: ScaleInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      animate={
        prefersReducedMotion || isInView
          ? { opacity: 1, scale: 1, y: 0 }
          : { opacity: 0, scale: 0.97, y: 16 }
      }
      className={className}
      initial={
        prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 16 }
      }
      ref={ref}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : {
              duration: 0.36,
              delay: Math.min(delay, 0.5),
              ease: [0.2, 0, 0, 1],
            }
      }
    >
      {children}
    </motion.div>
  );
}
