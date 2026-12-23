import type { SQL } from "drizzle-orm";
import { and, count, desc, eq, gte, lte, sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { USER_ROLE } from "@/lib/auth/roles";
import { getDb } from "@/lib/db";
import {
  blogReports,
  comments,
  events,
  likes,
  posts,
  projects,
  users,
  views,
} from "@/lib/db/schema";
import { requireAdminUser } from "@/lib/server/auth";

export interface PlatformStats {
  new_posts_today: number;
  new_projects_today: number;
  new_users_today: number;
  total_comments: number;
  total_likes: number;
  total_posts: number;
  total_projects: number;
  total_users: number;
  total_views: number;
}

export interface TrendingItem {
  author: string;
  created_at: string;
  id: string | number;
  likes: number;
  title: string;
  views: number;
}

export interface ContentGrowthPoint {
  date: string;
  posts: number;
  projects: number;
  users: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface RoleCount {
  count: number;
  label: string;
  role: "admin" | "moderator" | "user";
}

export interface StatusCount {
  count: number;
  label: string;
  status: string;
}

export interface CommunityHealthCounts {
  approved_events: number;
  featured_posts: number;
  featured_projects: number;
  pending_events: number;
  pending_reports: number;
  suspended_users: number;
}

function buildDateRange(days: number) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  return {
    startIso: startDate.toISOString(),
    startDateKey: startDate.toISOString().split("T")[0],
    endDateKey: endDate.toISOString().split("T")[0],
    days,
  };
}

function initDateMap(days: number, startDate: Date) {
  const dateMap = new Map<string, number>();
  // Inclusive: queries select rows `>= now - days`, which spans the start day
  // through today. Stopping at `< days` dropped today's bucket.
  for (let i = 0; i <= days; i += 1) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    dateMap.set(date.toISOString().split("T")[0], 0);
  }
  return dateMap;
}

/** UTC calendar day of a timestamp column, as "YYYY-MM-DD". */
function utcDay(column: PgColumn) {
  return sql<string>`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD')`;
}

/** Rows per UTC day since `since`, counted in SQL. */
function countPerDay(table: PgTable, column: PgColumn, since: Date) {
  const day = utcDay(column);
  return getDb()
    .select({ day, total: count() })
    .from(table)
    .where(gte(column, since))
    .groupBy(day);
}

/** `dateMap` (from initDateMap) with each in-range day's count filled in. */
function fillDateMap(
  dateMap: Map<string, number>,
  rows: { day: string; total: number }[]
) {
  for (const row of rows) {
    if (dateMap.has(row.day)) {
      dateMap.set(row.day, Number(row.total) || 0);
    }
  }
  return dateMap;
}

/** Scalar `count(*)` subquery, so one select can return many counts. */
function countOf(table: PgTable, where?: SQL) {
  return (
    where
      ? sql`(select count(*) from ${table} where ${where})`
      : sql`(select count(*) from ${table})`
  ).mapWith(Number);
}

export async function getPlatformStats(): Promise<{
  success: boolean;
  stats?: PlatformStats;
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();
    const [today] = new Date().toISOString().split("T");
    const todayStart = new Date(today);

    const [stats] = await db
      .select({
        total_users: count(),
        new_users_today:
          sql`count(*) filter (where ${gte(users.joinedAt, todayStart)})`.mapWith(
            Number
          ),
        total_projects: countOf(projects),
        new_projects_today: countOf(
          projects,
          gte(projects.createdAt, todayStart)
        ),
        total_posts: countOf(posts),
        new_posts_today: countOf(posts, gte(posts.createdAt, todayStart)),
        total_comments: countOf(comments),
        total_likes: countOf(likes),
        total_views: countOf(views),
      })
      .from(users);

    return { success: true, stats };
  } catch (error) {
    console.error("Get platform stats error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load platform stats",
    };
  }
}

function toTrendingItem(row: {
  id: string | number;
  title: string;
  viewCount: number;
  likeCount: number;
  createdAt: Date | null;
  authorName: string | null;
}): TrendingItem {
  return {
    id: row.id,
    title: row.title,
    views: Number(row.viewCount) || 0,
    likes: Number(row.likeCount) || 0,
    author: row.authorName || "Unknown",
    created_at: row.createdAt?.toISOString() ?? "",
  };
}

export async function getMostViewedProjects(limit = 10): Promise<{
  success: boolean;
  projects?: TrendingItem[];
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();

    const projectViewCount = sql<number>`count(${views.id})::int`;
    const projectRows = await db
      .select({
        id: projects.id,
        title: projects.title,
        viewCount: projectViewCount,
        likeCount: sql<number>`(select count(*)::int from ${likes} where ${likes.projectId} = ${projects.id})`,
        createdAt: projects.createdAt,
        authorName: users.displayName,
      })
      .from(projects)
      .innerJoin(users, eq(projects.authorId, users.id))
      .leftJoin(views, eq(views.projectId, projects.id))
      .groupBy(projects.id, users.displayName)
      .orderBy(desc(projectViewCount), desc(projects.createdAt))
      .limit(limit);

    return {
      success: true,
      projects: projectRows.map(toTrendingItem),
    };
  } catch (error) {
    console.error("Get most viewed projects error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to load projects",
    };
  }
}

export async function getMostViewedPosts(limit = 10): Promise<{
  success: boolean;
  posts?: TrendingItem[];
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();

    const postViewCount = sql<number>`count(${views.id})::int`;
    const postRows = await db
      .select({
        id: posts.id,
        title: posts.title,
        viewCount: postViewCount,
        likeCount: sql<number>`(select count(*)::int from ${likes} where ${likes.postId} = ${posts.id})`,
        createdAt: posts.createdAt,
        authorName: users.displayName,
      })
      .from(posts)
      .innerJoin(users, eq(posts.authorId, users.id))
      .leftJoin(views, eq(views.postId, posts.id))
      .where(eq(posts.status, "published"))
      .groupBy(posts.id, users.displayName)
      .orderBy(desc(postViewCount), desc(posts.createdAt))
      .limit(limit);

    return {
      success: true,
      posts: postRows.map(toTrendingItem),
    };
  } catch (error) {
    console.error("Get most viewed posts error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to load posts",
    };
  }
}

export async function getContentGrowthTimeSeries(days = 30): Promise<{
  success: boolean;
  data?: ContentGrowthPoint[];
  error?: string;
}> {
  try {
    await requireAdminUser();

    const { startIso, days: rangeDays } = buildDateRange(days);
    const startDate = new Date(startIso);

    const [userRows, projectRows, postRows] = await Promise.all([
      countPerDay(users, users.joinedAt, startDate),
      countPerDay(projects, projects.createdAt, startDate),
      countPerDay(posts, posts.createdAt, startDate),
    ]);

    const usersByDate = fillDateMap(
      initDateMap(rangeDays, startDate),
      userRows
    );
    const projectsByDate = fillDateMap(
      initDateMap(rangeDays, startDate),
      projectRows
    );
    const postsByDate = fillDateMap(
      initDateMap(rangeDays, startDate),
      postRows
    );

    const data: ContentGrowthPoint[] = Array.from(usersByDate.keys()).map(
      (date) => ({
        date,
        users: usersByDate.get(date) || 0,
        projects: projectsByDate.get(date) || 0,
        posts: postsByDate.get(date) || 0,
      })
    );

    return { success: true, data };
  } catch (error) {
    console.error("Get content growth time series error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load content growth",
    };
  }
}

export async function getProjectsByCategory(limit = 8): Promise<{
  success: boolean;
  categories?: CategoryCount[];
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();
    const rows = await db
      .select({
        category:
          sql<string>`coalesce(nullif(trim(${projects.category}), ''), 'Uncategorized')`.as(
            "category"
          ),
        count: count(),
      })
      .from(projects)
      .groupBy(
        sql`coalesce(nullif(trim(${projects.category}), ''), 'Uncategorized')`
      )
      .orderBy(desc(count()))
      .limit(limit);

    const categories = rows.map((row) => ({
      category: row.category,
      count: Number(row.count) || 0,
    }));

    return { success: true, categories };
  } catch (error) {
    console.error("Get projects by category error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load project categories",
    };
  }
}

export async function getUsersByRole(): Promise<{
  success: boolean;
  roles?: RoleCount[];
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();
    const rows = await db
      .select({ role: users.role, total: count() })
      .from(users)
      .groupBy(users.role);

    const counts = { admin: 0, moderator: 0, user: 0 };
    for (const row of rows) {
      if (row.role === USER_ROLE.ADMIN) {
        counts.admin += row.total;
      } else if (row.role === USER_ROLE.MODERATOR) {
        counts.moderator += row.total;
      } else {
        counts.user += row.total;
      }
    }

    return {
      success: true,
      roles: [
        { role: "admin", label: "Admin", count: counts.admin },
        { role: "moderator", label: "Moderator", count: counts.moderator },
        { role: "user", label: "User", count: counts.user },
      ],
    };
  } catch (error) {
    console.error("Get users by role error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load user roles",
    };
  }
}

export async function getPostsByStatus(): Promise<{
  success: boolean;
  statuses?: StatusCount[];
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();
    const rows = await db
      .select({ status: posts.status, total: count() })
      .from(posts)
      .groupBy(posts.status);
    const countFor = (status: string) =>
      rows.find((row) => row.status === status)?.total ?? 0;

    return {
      success: true,
      statuses: [
        {
          status: "published",
          label: "Published",
          count: countFor("published"),
        },
        { status: "draft", label: "Draft", count: countFor("draft") },
        { status: "archived", label: "Archived", count: countFor("archived") },
      ],
    };
  } catch (error) {
    console.error("Get posts by status error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load post statuses",
    };
  }
}

export async function getCommunityHealthCounts(): Promise<{
  success: boolean;
  counts?: CommunityHealthCounts;
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();
    const [counts] = await db
      .select({
        pending_events:
          sql`count(*) filter (where ${eq(events.approved, false)})`.mapWith(
            Number
          ),
        approved_events:
          sql`count(*) filter (where ${eq(events.approved, true)})`.mapWith(
            Number
          ),
        pending_reports: countOf(
          blogReports,
          eq(blogReports.status, "pending")
        ),
        featured_projects: countOf(projects, eq(projects.featured, true)),
        featured_posts: countOf(posts, eq(posts.featured, true)),
        suspended_users: countOf(users, eq(users.isSuspended, true)),
      })
      .from(events);

    return { success: true, counts };
  } catch (error) {
    console.error("Get community health counts error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load community health",
    };
  }
}

export async function getPeriodSignupStats(days = 30): Promise<{
  success: boolean;
  new_users?: number;
  new_projects?: number;
  new_posts?: number;
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();
    const { startIso } = buildDateRange(days);
    const startDate = new Date(startIso);

    const [stats] = await db
      .select({
        new_users: count(),
        new_projects: countOf(projects, gte(projects.createdAt, startDate)),
        new_posts: countOf(posts, gte(posts.createdAt, startDate)),
      })
      .from(users)
      .where(gte(users.joinedAt, startDate));

    return { success: true, ...stats };
  } catch (error) {
    console.error("Get period signup stats error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load period stats",
    };
  }
}

export async function getAnalyticsTimeSeries(days = 30): Promise<{
  success: boolean;
  data?: {
    dates: string[];
    views: number[];
    likes: number[];
    comments: number[];
  };
  error?: string;
}> {
  try {
    await requireAdminUser();

    const db = getDb();
    const { startIso, startDateKey, endDateKey } = buildDateRange(days);
    const startDate = new Date(startIso);

    const viewDay = sql<string>`${views.viewDate}::text`;
    const [viewRows, likeRows, commentRows] = await Promise.all([
      db
        .select({ day: viewDay, total: count() })
        .from(views)
        .where(
          and(
            gte(views.viewDate, startDateKey),
            lte(views.viewDate, endDateKey)
          )
        )
        .groupBy(views.viewDate),
      countPerDay(likes, likes.createdAt, startDate),
      countPerDay(comments, comments.createdAt, startDate),
    ]);

    // Inclusive of today (see initDateMap), so the series length is stable.
    const viewsByDate = fillDateMap(initDateMap(days, startDate), viewRows);
    const likesByDate = fillDateMap(initDateMap(days, startDate), likeRows);
    const commentsByDate = fillDateMap(
      initDateMap(days, startDate),
      commentRows
    );
    const dates = Array.from(viewsByDate.keys());

    return {
      success: true,
      data: {
        dates,
        views: dates.map((date) => viewsByDate.get(date) || 0),
        likes: dates.map((date) => likesByDate.get(date) || 0),
        comments: dates.map((date) => commentsByDate.get(date) || 0),
      },
    };
  } catch (error) {
    console.error("Get analytics time series error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load analytics",
    };
  }
}
