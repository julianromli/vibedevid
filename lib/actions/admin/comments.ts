import type { SQL } from "drizzle-orm";
import { and, count, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { requireAdminOrModerator } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { blogReports, comments, posts, projects, users } from "@/lib/db/schema";
import { requireUser } from "@/lib/server/auth";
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

/** Comment-report moderation is open to admins and moderators. */
async function checkModeratorAccess() {
  const user = await requireUser();
  await requireAdminOrModerator(user.id);
  return user;
}

interface EntityRef {
  slug: string;
  title: string;
}

function describeReportEntity(
  entityInfo: { type: "post" | "project"; entityId: string } | undefined,
  postMap: Map<string, EntityRef>,
  projectMap: Map<number, EntityRef>
): Pick<
  ReportedComment,
  "entity_type" | "entity_id" | "entity_slug" | "entity_title"
> {
  if (!entityInfo) {
    return {
      entity_type: "post",
      entity_id: "",
      entity_slug: "",
      entity_title: "Unknown",
    };
  }
  const entity =
    entityInfo.type === "post"
      ? postMap.get(entityInfo.entityId)
      : projectMap.get(Number(entityInfo.entityId));
  return {
    entity_type: entityInfo.type,
    entity_id: entityInfo.entityId,
    entity_slug: entity?.slug ?? "",
    entity_title:
      entity?.title ||
      (entityInfo.type === "post" ? "Unknown Post" : "Unknown Project"),
  };
}

export async function getReportedComments(
  filters: ReportFilters = {},
  page = 1,
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<GetReportedCommentsResult> {
  try {
    await checkModeratorAccess();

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
        })
        .from(blogReports)
        .leftJoin(comments, eq(blogReports.commentId, comments.id))
        .leftJoin(users, eq(comments.userId, users.id))
        .where(whereClause)
        .orderBy(desc(blogReports.createdAt))
        .limit(pageSize)
        .offset(offset),
    ]);

    const commentIds = reportRows
      .map((r) => r.commentId)
      .filter(Boolean) as string[];

    const allComments =
      commentIds.length > 0
        ? await db
            .select({
              id: comments.id,
              postId: comments.postId,
              projectId: comments.projectId,
            })
            .from(comments)
            .where(inArray(comments.id, commentIds))
        : [];

    const commentEntityMap = new Map<
      string,
      { type: "post" | "project"; entityId: string }
    >();
    for (const comment of allComments) {
      if (comment.postId) {
        commentEntityMap.set(comment.id, {
          type: "post",
          entityId: comment.postId,
        });
      } else if (comment.projectId) {
        commentEntityMap.set(comment.id, {
          type: "project",
          entityId: String(comment.projectId),
        });
      }
    }

    const postIds = [
      ...new Set(allComments.flatMap((c) => (c.postId ? [c.postId] : []))),
    ];
    const projectIds = [
      ...new Set(
        allComments.flatMap((c) => (c.projectId ? [c.projectId] : []))
      ),
    ];

    const [postRows, projectRows, reporterRows] = await Promise.all([
      postIds.length > 0
        ? db
            .select({ id: posts.id, title: posts.title, slug: posts.slug })
            .from(posts)
            .where(inArray(posts.id, postIds))
        : Promise.resolve([]),
      projectIds.length > 0
        ? db
            .select({
              id: projects.id,
              title: projects.title,
              slug: projects.slug,
            })
            .from(projects)
            .where(inArray(projects.id, projectIds))
        : Promise.resolve([]),
      db
        .select({
          reportId: blogReports.id,
          reporterId: blogReports.reporterId,
          displayName: users.displayName,
          username: users.username,
        })
        .from(blogReports)
        .leftJoin(users, eq(blogReports.reporterId, users.id))
        // Only this page's reports, not every report matching the filter.
        .where(
          reportRows.length > 0
            ? inArray(
                blogReports.id,
                reportRows.map((r) => r.id)
              )
            : sql`false`
        ),
    ]);

    const postMap = new Map<string, EntityRef>(
      postRows.map((p) => [p.id, { slug: p.slug, title: p.title }])
    );
    const projectMap = new Map<number, EntityRef>(
      projectRows.map((p) => [p.id, { slug: p.slug, title: p.title }])
    );
    const reporterMap = new Map(
      reporterRows.map((r) => [
        r.reportId,
        {
          id: r.reporterId || "",
          display_name: r.displayName || "Unknown",
          username: r.username || "unknown",
        },
      ])
    );

    const formattedReports: ReportedComment[] = reportRows.map((report) => {
      const entityInfo = report.commentId
        ? commentEntityMap.get(report.commentId)
        : undefined;
      const { entity_type, entity_id, entity_slug, entity_title } =
        describeReportEntity(entityInfo, postMap, projectMap);

      const reporter = reporterMap.get(report.id);

      return {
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
        reporter: reporter || {
          id: report.reporterId || "",
          display_name: "Unknown",
          username: "unknown",
        },
        entity_type,
        entity_id,
        entity_slug,
        entity_title,
      };
    });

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

export async function adminDeleteComment(
  commentId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await checkModeratorAccess();

    const db = getDb();

    await db.delete(blogReports).where(eq(blogReports.commentId, commentId));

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

export async function dismissReport(
  reportId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await checkModeratorAccess();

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
    await checkModeratorAccess();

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
