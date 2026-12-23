import { getRequest } from "@tanstack/react-start/server";
import type { SQL } from "drizzle-orm";
import { and, desc, eq } from "drizzle-orm";
import { guestCommentNameError } from "@/lib/comment-policy";
import { getDb } from "@/lib/db";
import { blogReports, comments, posts, users } from "@/lib/db/schema";
import { mutationBlockReason } from "@/lib/server/account-status";
import { getServerSession } from "@/lib/server/auth";
import { clientIpFromHeaders, consumeRateLimit } from "@/lib/server/rate-limit";
import { isPgUniqueViolation } from "@/lib/slug";
import type {
  Comment,
  CommentEntityType,
  CommentResult,
  CreateCommentInput,
  GetCommentsResult,
} from "@/types/comments";

/** Why a guest may not comment right now (bad name or rate limit), or null. */
async function guestCommentBlockReason(
  guestName: CreateCommentInput["guestName"]
): Promise<string | null> {
  const nameError = guestCommentNameError(guestName);
  if (nameError) {
    return nameError;
  }

  let headers: Headers | undefined;
  try {
    ({ headers } = getRequest());
  } catch {
    headers = undefined;
  }
  const ip = headers ? clientIpFromHeaders(headers) : "unknown";
  const allowed = await consumeRateLimit(
    `guest-comment:${ip}`,
    5,
    10 * 60 * 1000
  );
  return allowed ? null : "Too many comments. Try again later.";
}

function toCommentAuthor(row: {
  userProfileId: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  role: number | null;
  authorName: string | null;
}): Comment["author"] {
  if (row.userProfileId) {
    return {
      id: row.userProfileId,
      displayName: row.displayName ?? "",
      avatarUrl: row.avatarUrl,
      role: row.role,
    };
  }
  if (row.authorName) {
    return {
      id: "guest",
      displayName: row.authorName,
      avatarUrl: null,
      role: null,
    };
  }
  return null;
}

export async function createComment(
  input: CreateCommentInput
): Promise<CommentResult & { comment?: Comment }> {
  const { entityType, entityId, content, guestName } = input;

  if (!(entityId && content)) {
    return { success: false, error: "Entity ID and content are required" };
  }

  if (content.trim().length < 2) {
    return {
      success: false,
      error: "Comment too short (minimum 2 characters)",
    };
  }

  const session = await getServerSession();
  const userId = session?.user?.id ?? null;

  // Blog posts only take comments from signed-in users (the UI renders
  // allowGuest={false}); enforce it here, not just in the client.
  if (!userId && entityType === "post") {
    return { success: false, error: "You must be logged in to comment" };
  }

  const blocked = userId
    ? await mutationBlockReason(userId)
    : await guestCommentBlockReason(guestName);
  if (blocked) {
    return { success: false, error: blocked };
  }

  const db = getDb();

  const insertValues: {
    content: string;
    userId: string | null;
    authorName?: string;
    postId?: string;
    projectId?: number;
  } = {
    content: content.trim(),
    userId,
  };

  if (entityType === "post") {
    // No comments on drafts/archived posts (or non-existent IDs).
    const [post] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.id, entityId), eq(posts.status, "published")))
      .limit(1)
      .catch(() => []);
    if (!post) {
      return { success: false, error: "Post not found" };
    }
    insertValues.postId = entityId;
  } else {
    const projectId = Number(entityId);
    if (!Number.isInteger(projectId)) {
      return { success: false, error: "Invalid project ID" };
    }
    insertValues.projectId = projectId;
  }

  if (!userId && guestName) {
    insertValues.authorName = guestName.trim();
  }

  try {
    const [created] = await db
      .insert(comments)
      .values(insertValues)
      .returning({ id: comments.id });
    // Return the comment as the list shows it, so the client can append it
    // without refetching the whole list.
    const [comment] = created
      ? await selectComments(eq(comments.id, created.id))
      : [];
    return { success: true, comment };
  } catch (error) {
    console.error("Create comment error:", error);
    return { success: false, error: "Failed to add comment" };
  }
}

/** Comments with their author, newest first. */
async function selectComments(where: SQL): Promise<Comment[]> {
  const rows = await getDb()
    .select({
      id: comments.id,
      content: comments.content,
      createdAt: comments.createdAt,
      userId: comments.userId,
      authorName: comments.authorName,
      userProfileId: users.id,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
      role: users.role,
    })
    .from(comments)
    .leftJoin(users, eq(comments.userId, users.id))
    .where(where)
    .orderBy(desc(comments.createdAt));

  return rows.map((row) => ({
    id: row.id,
    content: row.content,
    createdAt: row.createdAt?.toISOString() ?? "",
    isGuest: !row.userId,
    author: toCommentAuthor(row),
  }));
}

export async function getComments(
  entityType: CommentEntityType,
  entityId: string
): Promise<GetCommentsResult> {
  if (!entityId) {
    return { comments: [], error: "Entity ID is required" };
  }

  const whereClause =
    entityType === "post"
      ? eq(comments.postId, entityId)
      : eq(comments.projectId, Number(entityId));

  try {
    return { comments: await selectComments(whereClause) };
  } catch (error) {
    console.error("Get comments error:", error);
    return { comments: [], error: "Failed to load comments" };
  }
}

export async function reportComment(
  commentId: string,
  reason: string
): Promise<CommentResult> {
  const session = await getServerSession();

  if (!session?.user) {
    return {
      success: false,
      error: "You must be logged in to report comments",
    };
  }

  const blocked = await mutationBlockReason(session.user.id);
  if (blocked) {
    return { success: false, error: blocked };
  }

  if (!(commentId && reason)) {
    return { success: false, error: "Comment ID and reason are required" };
  }

  const db = getDb();

  try {
    await db.insert(blogReports).values({
      commentId,
      reporterId: session.user.id,
      reason: reason.trim(),
    });
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      return {
        success: false,
        error: "You have already reported this comment",
      };
    }
    console.error("Report comment error:", error);
    return { success: false, error: "Failed to report comment" };
  }

  return { success: true };
}
