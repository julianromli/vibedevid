import type { SQL } from "drizzle-orm";
import { and, count, desc, eq, gte, lte } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/lib/db";
import { blogReports, comments, posts, projects, users } from "@/lib/db/schema";
import { requireStaffUser } from "@/lib/server/auth";
import { DEFAULT_PAGE_SIZE } from "./schemas";

export interface ReportedComment {
  comment: {
    id: string;
    content: string;
    created_at: string;
    user_id: string | null;
    author_name: string | null;
    author: {
      id: string;
      display_name: string;
      avatar_url: string | null;
    } | null;
    isGuest: boolean;
  };
  comment_id: string;
  created_at: string;
  entity_id: string;
  /** Public URL slug of the post/project; "" when the entity is gone. */
  entity_slug: string;
  entity_title: string;
  entity_type: "post" | "project";
  id: string;
  reason: string;
  reporter: {
    id: string;
    display_name: string;
    username: string;
  };
  reporter_id: string;
  status: "pending" | "reviewed" | "dismissed";
}

export interface GetReportedCommentsResult {
  error?: string;
  reports: ReportedComment[];
  totalCount: number;
}

export interface ReportFilters {
  dateFrom?: string;
  dateTo?: string;
  status?: "all" | "pending" | "reviewed" | "dismissed";
}

/** Reporter profile; the comment author uses the plain `users` table. */
const reporters = alias(users, "reporters");

function describeReportEntity(row: {
  commentPostId: string | null;
  commentProjectId: number | null;
  postSlug: string | null;
  postTitle: string | null;
  projectSlug: string | null;
  projectTitle: string | null;
}): Pick<
  ReportedComment,
  "entity_type" | "entity_id" | "entity_slug" | "entity_title"
> {
  if (row.commentPostId) {
    return {
      entity_type: "post",
      entity_id: row.commentPostId,
      entity_slug: row.postSlug ?? "",
      entity_title: row.postTitle || "Unknown Post",
    };
  }
  if (row.commentProjectId) {
    return {
      entity_type: "project",
      entity_id: String(row.commentProjectId),
      entity_slug: row.projectSlug ?? "",
      entity_title: row.projectTitle || "Unknown Project",
    };
  }
  return {
    entity_type: "post",
    entity_id: "",
    entity_slug: "",
    entity_title: "Unknown",
  };
}

export async function getReportedComments(
  filters: ReportFilters = {},
  page = 1,
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<GetReportedCommentsResult> {
  try {
    await requireStaffUser();

    const db = getDb();
    const conditions: SQL[] = [];

    if (filters.status && filters.status !== "all") {
      conditions.push(eq(blogReports.status, filters.status));
    }
    if (filters.dateFrom) {
      conditions.push(gte(blogReports.createdAt, new Date(filters.dateFrom)));
    }
    if (filters.dateTo) {
      conditions.push(lte(blogReports.createdAt, new Date(filters.dateTo)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * pageSize;

    const [totalResult, reportRows] = await Promise.all([
      db.select({ value: count() }).from(blogReports).where(whereClause),
      db
        .select({
          id: blogReports.id,
          commentId: blogReports.commentId,
          reporterId: blogReports.reporterId,
          reason: blogReports.reason,
          status: blogReports.status,
          createdAt: blogReports.createdAt,
          commentContent: comments.content,
          commentCreatedAt: comments.createdAt,
          commentUserId: comments.userId,
          commentAuthorName: comments.authorName,
          commentPostId: comments.postId,
          commentProjectId: comments.projectId,
          authorId: users.id,
          authorDisplayName: users.displayName,
          authorAvatarUrl: users.avatarUrl,
          postSlug: posts.slug,
          postTitle: posts.title,
          projectSlug: projects.slug,
          projectTitle: projects.title,
          reporterDisplayName: reporters.displayName,
          reporterUsername: reporters.username,
        })
        .from(blogReports)
        .leftJoin(comments, eq(blogReports.commentId, comments.id))
        .leftJoin(users, eq(comments.userId, users.id))
        .leftJoin(posts, eq(comments.postId, posts.id))
        .leftJoin(projects, eq(comments.projectId, projects.id))
        .leftJoin(reporters, eq(blogReports.reporterId, reporters.id))
        .where(whereClause)
        .orderBy(desc(blogReports.createdAt))
        .limit(pageSize)
        .offset(offset),
    ]);

    const formattedReports: ReportedComment[] = reportRows.map((report) => ({
      id: report.id,
      comment_id: report.commentId || "",
      reporter_id: report.reporterId || "",
      reason: report.reason,
      status: (report.status || "pending") as ReportedComment["status"],
      created_at: report.createdAt?.toISOString() ?? "",
      comment: {
        id: report.commentId || "",
        content: report.commentContent || "",
        created_at: report.commentCreatedAt?.toISOString() ?? "",
        user_id: report.commentUserId,
        author_name: report.commentAuthorName,
        author: report.authorId
          ? {
              id: report.authorId,
              display_name: report.authorDisplayName || "",
              avatar_url: report.authorAvatarUrl,
            }
          : null,
        isGuest: !report.commentUserId,
      },
      reporter: {
        id: report.reporterId || "",
        display_name: report.reporterDisplayName || "Unknown",
        username: report.reporterUsername || "unknown",
      },
      ...describeReportEntity(report),
    }));

    return {
      reports: formattedReports,
      totalCount: totalResult[0]?.value || 0,
    };
  } catch (error) {
    console.error("Get reported comments error:", error);
    return {
      reports: [],
      totalCount: 0,
      error: error instanceof Error ? error.message : "Failed to load reports",
    };
  }
}

// Only called from takeActionOnReport, which has already run requireStaffUser.
async function adminDeleteComment(
  commentId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = getDb();

    // Its reports go with it (blog_reports.comment_id ON DELETE CASCADE).
    const deletedRows = await db
      .delete(comments)
      .where(eq(comments.id, commentId))
      .returning({ id: comments.id });

    if (!deletedRows.length) {
      return { success: false, error: "Comment could not be deleted" };
    }

    return { success: true };
  } catch (error) {
    console.error("Admin delete comment error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to delete comment",
    };
  }
}

// Only called from takeActionOnReport, which has already run requireStaffUser.
async function dismissReport(
  reportId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = getDb();
    const updatedRows = await db
      .update(blogReports)
      .set({ status: "dismissed" })
      .where(eq(blogReports.id, reportId))
      .returning({ id: blogReports.id });

    if (!updatedRows.length) {
      return { success: false, error: "Report not found" };
    }

    return { success: true };
  } catch (error) {
    console.error("Dismiss report error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to dismiss report",
    };
  }
}

export async function takeActionOnReport(
  reportId: string,
  action: "delete" | "dismiss" | "warn"
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireStaffUser();

    const db = getDb();

    const [report] = await db
      .select({ commentId: blogReports.commentId })
      .from(blogReports)
      .where(eq(blogReports.id, reportId))
      .limit(1);

    if (!report) {
      return { success: false, error: "Report not found" };
    }

    if (action === "delete") {
      // A report whose comment is already gone cannot be acted on; this is
      // the same result adminDeleteComment returns when nothing is deleted.
      if (!report.commentId) {
        return { success: false, error: "Comment could not be deleted" };
      }
      // Deleting the comment also removes this report (and any others for
      // the same comment) via blog_reports.comment_id ON DELETE CASCADE, so
      // there is no report row left to mark as reviewed.
      return await adminDeleteComment(report.commentId);
    }
    if (action === "dismiss") {
      return await dismissReport(reportId);
    }
    if (action === "warn") {
      const updatedRows = await db
        .update(blogReports)
        .set({ status: "reviewed" })
        .where(eq(blogReports.id, reportId))
        .returning({ id: blogReports.id });

      if (!updatedRows.length) {
        return { success: false, error: "Report not found" };
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Take action on report error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to take action",
    };
  }
}
