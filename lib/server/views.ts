import { getRequest } from "@tanstack/react-start/server";
import { isBotUserAgent } from "@/lib/bot-user-agent";
import { getDb } from "@/lib/db";
import { views } from "@/lib/db/schema";
import { getServerSession } from "@/lib/server/auth";

const SESSION_ID_PATTERN = /^[A-Za-z0-9-]{8,80}$/u;

type ViewTarget = { projectId: number } | { postId: string };

function isBotRequest(): boolean {
  try {
    return isBotUserAgent(getRequest().headers.get("user-agent"));
  } catch {
    return isBotUserAgent(null);
  }
}

/**
 * Record one view of a project or blog post for this browser session and
 * calendar day. Bots and malformed session ids are ignored; a repeat view
 * hits the per-session-per-day unique index and is dropped.
 */
export async function recordView(
  target: ViewTarget,
  sessionId: string
): Promise<void> {
  const normalizedSession = sessionId.trim();
  if (!SESSION_ID_PATTERN.test(normalizedSession) || isBotRequest()) {
    return;
  }

  const session = await getServerSession();

  try {
    await getDb()
      .insert(views)
      .values({
        ...target,
        userId: session?.user?.id ?? null,
        sessionId: normalizedSession,
        viewDate: new Date().toISOString().slice(0, 10),
      })
      .onConflictDoNothing();
  } catch (error) {
    // An id that no longer exists fails the foreign key.
    console.error("recordView failed:", error);
  }
}
