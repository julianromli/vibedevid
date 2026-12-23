import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
 * Entrance animations in CSS only, so server-rendered content is never stuck
 * hidden waiting for JS. The tw-animate-css entrance plays at first paint;
 * `.scroll-reveal` (app/globals.css) ties it to scrolling where the browser
 * supports scroll-driven animations. Reduced motion shows content at once.
 */
const ENTER =
  "animate-in fade-in fill-mode-backwards ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:animate-none scroll-reveal";

/** Delays are capped so late content never waits long. */
function delayStyle(delay: number): CSSProperties | undefined {
  return delay > 0 ? { animationDelay: `${Math.min(delay, 0.5)}s` } : undefined;
}

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  /** Seconds. */
  delay?: number;
  /** Seconds. */
  duration?: number;
  /** No longer used: kept so call sites need not change. */
  margin?: string;
  /** No longer used: kept so call sites need not change. */
  once?: boolean;
}

export function ScrollReveal({
  children,
  delay = 0,
  duration = 0.5,
  className,
}: ScrollRevealProps) {
  return (
    <div
      className={cn(ENTER, "slide-in-from-bottom-4", className)}
      style={{ animationDuration: `${duration}s`, ...delayStyle(delay) }}
    >
      {children}
    </div>
  );
}

interface StaggerContainerProps {
  children: ReactNode;
  className?: string;
  /** Seconds between items. */
  staggerDelay?: number;
}

/** Children must be `StaggerItem`s; each waits for its position in the list. */
export function StaggerContainer({
  children,
  className,
  staggerDelay = 0.06,
}: StaggerContainerProps) {
  return (
    <div
      className={className}
      style={
        {
          "--stagger-delay": `${Math.min(staggerDelay, 0.06)}s`,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className }: StaggerItemProps) {
  return (
    <div
      className={cn(
        ENTER,
        "slide-in-from-bottom-4 stagger-item duration-300",
        className
      )}
    >
      {children}
    </div>
  );
}

interface ScaleInProps {
  children: ReactNode;
  className?: string;
  /** Seconds. */
  delay?: number;
}

export function ScaleIn({ children, delay = 0, className }: ScaleInProps) {
  return (
    <div
      className={cn(
        ENTER,
        "zoom-in-97 slide-in-from-bottom-4 duration-350",
        className
      )}
      style={delayStyle(delay)}
    >
      {children}
    </div>
  );
}
