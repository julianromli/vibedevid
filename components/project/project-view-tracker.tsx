import { useEffect } from "react";
import { recordProjectViewFn } from "@/lib/actions/projects.functions";
import { getCurrentSessionId } from "@/lib/client-analytics";

interface ProjectViewTrackerProps {
  slug: string;
}

export function ProjectViewTracker({ slug }: ProjectViewTrackerProps) {
  // Runs once per slug. A StrictMode double-run clears the first timer, so
  // still one request; the server ignores repeats per session and day anyway.
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void recordProjectViewFn({
        data: { slug, sessionId: getCurrentSessionId() },
      }).catch((error: unknown) => {
        console.error("Failed to record project view:", error);
      });
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [slug]);

  return null;
}
