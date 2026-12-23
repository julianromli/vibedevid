import { getProjectIdBySlug } from "@/lib/server/project-slug";
import { recordView } from "@/lib/server/views";

/** Record one project view for this browser session and calendar day. */
export async function recordProjectView(
  slug: string,
  sessionId: string
): Promise<void> {
  const projectId = await getProjectIdBySlug(slug.trim());
  if (projectId !== null) {
    await recordView({ projectId }, sessionId);
  }
}
