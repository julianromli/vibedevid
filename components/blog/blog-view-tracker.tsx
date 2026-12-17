import { useEffect, useRef } from "react";
import { incrementBlogPostViewsFn } from "@/lib/actions/blog.functions";
import { getCurrentSessionId } from "@/lib/client-analytics";

interface BlogViewTrackerProps {
  postId: string;
}

export function BlogViewTracker({ postId }: BlogViewTrackerProps) {
  const trackedPostId = useRef<string | null>(null);

  useEffect(() => {
    // Prevent double tracking in development (StrictMode)
    if (trackedPostId.current === postId) {
      return;
    }
    trackedPostId.current = postId;

    const trackView = async () => {
      try {
        const sessionId = getCurrentSessionId();
        await incrementBlogPostViewsFn({ data: { postId, sessionId } });
      } catch (error) {
        console.error("[BlogViewTracker] Failed to track view:", error);
      }
    };

    // Small delay to ensure page is loaded
    const timeoutId = setTimeout(trackView, 500);

    return () => clearTimeout(timeoutId);
  }, [postId]);

  // This component doesn't render anything
  return null;
}
