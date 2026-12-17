"use client";

import type { ReactNode } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Matches `--animate-auth-step-out` in globals.css. */
export const STEP_EXIT_MS = 120;

/**
 * Fades the current step out before the next one mounts (and plays its own
 * step-in). The leaving step keeps its last props, stays in the same tree
 * position so it does not remount, and is inert while it fades.
 */
export function StepTransition({
  stepKey,
  children,
}: {
  stepKey: string;
  children: ReactNode;
}) {
  const [shownKey, setShownKey] = useState(stepKey);
  const lastShown = useRef<ReactNode>(children);
  const leaving = stepKey !== shownKey;

  useLayoutEffect(() => {
    if (!leaving) {
      lastShown.current = children;
    }
  });

  useEffect(() => {
    if (!leaving) {
      return;
    }
    const id = window.setTimeout(() => setShownKey(stepKey), STEP_EXIT_MS);
    return () => window.clearTimeout(id);
  }, [leaving, stepKey]);

  const content: ReactNode = leaving ? lastShown.current : children;

  return (
    <div
      className={
        leaving ? "animate-auth-step-out pointer-events-none" : undefined
      }
      data-leaving={leaving || undefined}
      data-step={shownKey}
      inert={leaving || undefined}
    >
      {content}
    </div>
  );
}
