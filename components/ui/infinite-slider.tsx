"use client";
import type { MotionValue } from "motion/react";
import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useState } from "react";
import useMeasure from "react-use-measure";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

export interface InfiniteSliderProps {
  children: React.ReactNode;
  className?: string;
  direction?: "horizontal" | "vertical";
  gap?: number;
  reverse?: boolean;
  speed?: number;
  speedOnHover?: number;
}

function getTranslationStyle(
  prefersReducedMotion: boolean,
  direction: "horizontal" | "vertical",
  translation: MotionValue<number>
) {
  if (prefersReducedMotion) {
    return {};
  }
  return direction === "horizontal" ? { x: translation } : { y: translation };
}

export function InfiniteSlider({
  children,
  gap = 16,
  speed = 100,
  speedOnHover,
  direction = "horizontal",
  reverse = false,
  className,
}: InfiniteSliderProps) {
  const [currentSpeed, setCurrentSpeed] = useState(speed);
  const [ref, { width, height }] = useMeasure();
  const translation = useMotionValue(0);
  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)"
  );

  useEffect(() => {
    setCurrentSpeed(speed);
  }, [speed]);

  useEffect(() => {
    if (prefersReducedMotion) {
      translation.set(0);
      return;
    }

    const size = direction === "horizontal" ? width : height;

    if (!size) {
      return;
    }

    let controls: ReturnType<typeof animate> | undefined;
    let isStopped = false;
    const contentSize = size + gap;
    const from = reverse ? -contentSize / 2 : 0;
    const to = reverse ? 0 : -contentSize / 2;

    const startAnimation = (startAt: number) => {
      const distanceToTravel = Math.abs(to - startAt);
      const duration = distanceToTravel / Math.max(currentSpeed, 1);

      controls = animate(translation, [startAt, to], {
        ease: "linear",
        duration,
        onComplete: () => {
          if (isStopped) {
            return;
          }
          translation.set(from);
          startAnimation(from);
        },
      });
    };

    const current = translation.get();
    const start = Math.abs(current - to) < 1 ? from : current;
    startAnimation(start);

    return () => {
      isStopped = true;
      controls?.stop();
    };
  }, [
    translation,
    currentSpeed,
    width,
    height,
    gap,
    direction,
    reverse,
    prefersReducedMotion,
  ]);

  const hoverProps =
    speedOnHover && !prefersReducedMotion
      ? {
          onHoverStart: () => setCurrentSpeed(speedOnHover),
          onHoverEnd: () => setCurrentSpeed(speed),
        }
      : {};

  return (
    <div className={cn("overflow-hidden", className)}>
      <motion.div
        className={cn(
          "flex w-max",
          prefersReducedMotion && "w-full flex-wrap justify-center"
        )}
        ref={ref}
        style={{
          ...getTranslationStyle(prefersReducedMotion, direction, translation),
          gap: `${gap}px`,
          flexDirection: direction === "horizontal" ? "row" : "column",
        }}
        {...hoverProps}
      >
        {children}
        {!prefersReducedMotion && children}
      </motion.div>
    </div>
  );
}
