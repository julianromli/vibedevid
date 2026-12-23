import { createServerFn } from "@tanstack/react-start";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { likes, projects } from "@/lib/db/schema";
import { mutationBlockReason } from "@/lib/server/account-status";
import { getServerSession } from "@/lib/server/auth";

async function resolveProjectId(identifier: string): Promise<number | null> {
  const db = getDb();
  const numericId = Number.parseInt(identifier, 10);

  if (!Number.isNaN(numericId) && String(numericId) === identifier.trim()) {
    const [row] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, numericId))
      .limit(1);
    return row?.id ?? null;
  }

  const [row] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.slug, identifier))
    .limit(1);

  return row?.id ?? null;
}

// The project page reads the like count and the viewer's like status in its
// loader (lib/server/project-public.ts#getProjectBySlug).
export const toggleLikeFn = createServerFn({ method: "POST" })
  .validator(z.object({ projectIdentifier: z.string().min(1) }))
  .handler(async ({ data: { projectIdentifier } }) => {
    const session = await getServerSession();
    if (!session?.user) {
      return { error: "You must be logged in to like projects" };
    }

    const blocked = await mutationBlockReason(session.user.id);
    if (blocked) {
      return { error: blocked };
    }

    const db = getDb();

    try {
      const projectId = await resolveProjectId(projectIdentifier);
      if (projectId === null) {
        return { error: "Project not found" };
      }

      // Unlike if a like exists; otherwise like. The unique index on
      // (user_id, project_id) makes a concurrent double-like a no-op.
      const removed = await db
        .delete(likes)
        .where(
          and(eq(likes.projectId, projectId), eq(likes.userId, session.user.id))
        )
        .returning({ id: likes.id });

      const isLiked = removed.length === 0;
      if (isLiked) {
        await db
          .insert(likes)
          .values({ projectId, userId: session.user.id })
          .onConflictDoNothing();
      }

      const [countResult] = await db
        .select({ total: count() })
        .from(likes)
        .where(eq(likes.projectId, projectId));

      return {
        success: true,
        isLiked,
        totalLikes: countResult?.total ?? 0,
        error: null,
      };
    } catch (error) {
      console.error("Toggle like error:", error);
      return { error: "An unexpected error occurred. Please try again." };
    }
  });
