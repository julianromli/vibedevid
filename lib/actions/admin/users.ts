import type { SQL } from "drizzle-orm";
import { and, count, desc, eq, ilike, inArray, isNull, or } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { containsPattern } from "@/lib/db/like-pattern";
import { toUserProfile } from "@/lib/db/mappers";
import {
  authUser,
  comments,
  likes,
  posts,
  projects,
  users,
} from "@/lib/db/schema";
import { requireUser } from "@/lib/server/auth";
import { ROLES } from "./schemas";

const DEFAULT_PAGE_SIZE = 20;

export interface AdminUser {
  avatar_url: string | null;
  bio: string | null;
  display_name: string;
  email: string;
  github_url: string | null;
  id: string;
  is_suspended: boolean;
  joined_at: string;
  location: string | null;
  role: number;
  stats: {
    projects_count: number;
    posts_count: number;
    comments_count: number;
    likes_received: number;
  };
  twitter_url: string | null;
  updated_at: string;
  username: string;
  website: string | null;
}

export interface GetAllUsersResult {
  error?: string;
  totalCount: number;
  users: AdminUser[];
}

export interface UserFilters {
  role?: "all" | "admin" | "moderator" | "user";
  search?: string;
  status?: "all" | "active" | "suspended";
}

async function checkAdminAccess() {
  const user = await requireUser();
  await requireAdmin(user.id);
  return user;
}

function buildUserFilterConditions(filters: UserFilters): (SQL | undefined)[] {
  const conditions: (SQL | undefined)[] = [];

  if (filters.role && filters.role !== "all") {
    const roleMap: Record<string, number> = {
      admin: ROLES.ADMIN,
      moderator: ROLES.MODERATOR,
      user: ROLES.USER,
    };
    conditions.push(eq(users.role, roleMap[filters.role]));
  }

  if (filters.status === "suspended") {
    conditions.push(eq(users.isSuspended, true));
  } else if (filters.status === "active") {
    conditions.push(
      or(eq(users.isSuspended, false), isNull(users.isSuspended))
    );
  }

  if (filters.search) {
    const pattern = containsPattern(filters.search);
    conditions.push(
      or(ilike(users.username, pattern), ilike(users.displayName, pattern))
    );
  }

  return conditions;
}

/** Counts rows per user id; rows without a user id are skipped. */
function countByUserId(userIds: (string | null)[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const userId of userIds) {
    if (userId) {
      counts[userId] = (counts[userId] || 0) + 1;
    }
  }
  return counts;
}

export async function getAllUsers(
  filters: UserFilters = {},
  page = 1,
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<GetAllUsersResult> {
  try {
    await checkAdminAccess();

    const db = getDb();
    const conditions = buildUserFilterConditions(filters);
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * pageSize;

    const [totalResult, userRows] = await Promise.all([
      db.select({ value: count() }).from(users).where(whereClause),
      db
        .select()
        .from(users)
        .where(whereClause)
        .orderBy(desc(users.joinedAt))
        .limit(pageSize)
        .offset(offset),
    ]);

    const userIds = userRows.map((u) => u.id);

    const [projectRows, postRows, commentRows, likeRows, authRows] =
      await Promise.all([
        userIds.length > 0
          ? db
              .select({ authorId: projects.authorId })
              .from(projects)
              .where(inArray(projects.authorId, userIds))
          : Promise.resolve([]),
        userIds.length > 0
          ? db
              .select({ authorId: posts.authorId })
              .from(posts)
              .where(inArray(posts.authorId, userIds))
          : Promise.resolve([]),
        userIds.length > 0
          ? db
              .select({ userId: comments.userId })
              .from(comments)
              .where(inArray(comments.userId, userIds))
          : Promise.resolve([]),
        userIds.length > 0
          ? db
              .select({ userId: likes.userId })
              .from(likes)
              .where(inArray(likes.userId, userIds))
          : Promise.resolve([]),
        userIds.length > 0
          ? db
              .select({ id: authUser.id, email: authUser.email })
              .from(authUser)
              .where(inArray(authUser.id, userIds))
          : Promise.resolve([]),
      ]);

    const projectsCount = countByUserId(projectRows.map((p) => p.authorId));
    const postsCount = countByUserId(postRows.map((p) => p.authorId));
    const commentsCount = countByUserId(commentRows.map((c) => c.userId));
    const likesCount = countByUserId(likeRows.map((l) => l.userId));

    const emailMap: Record<string, string> = {};
    for (const authRow of authRows) {
      emailMap[authRow.id] = authRow.email || "";
    }

    const formattedUsers: AdminUser[] = userRows.map((row) => {
      const mapped = toUserProfile(row);
      return {
        id: mapped.id,
        username: mapped.username,
        display_name: mapped.displayName,
        email: emailMap[mapped.id] || "",
        bio: mapped.bio,
        avatar_url: mapped.avatarUrl,
        location: mapped.location,
        website: mapped.website,
        github_url: mapped.githubUrl,
        twitter_url: mapped.twitterUrl,
        role: mapped.role || 2,
        joined_at: mapped.joinedAt ?? "",
        updated_at: mapped.updatedAt ?? "",
        is_suspended: mapped.isSuspended || false,
        stats: {
          projects_count: projectsCount[mapped.id] || 0,
          posts_count: postsCount[mapped.id] || 0,
          comments_count: commentsCount[mapped.id] || 0,
          likes_received: likesCount[mapped.id] || 0,
        },
      };
    });

    return {
      users: formattedUsers,
      totalCount: totalResult[0]?.value || 0,
    };
  } catch (error) {
    console.error("Get all users error:", error);
    return {
      users: [],
      totalCount: 0,
      error: error instanceof Error ? error.message : "Failed to load users",
    };
  }
}

export async function updateUserRole(
  userId: string,
  role: number
): Promise<{ success: boolean; error?: string }> {
  try {
    await checkAdminAccess();

    const db = getDb();
    await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId));

    return { success: true };
  } catch (error) {
    console.error("Update user role error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to update user role",
    };
  }
}

export async function suspendUser(
  userId: string,
  suspended: boolean,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await checkAdminAccess();

    const db = getDb();
    await db
      .update(users)
      .set({
        isSuspended: suspended,
        suspensionReason: reason || null,
        suspendedAt: suspended ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return { success: true };
  } catch (error) {
    console.error("Suspend user error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update user suspension status",
    };
  }
}

export async function getUserStats(userId: string): Promise<{
  success: boolean;
  stats?: AdminUser["stats"];
  error?: string;
}> {
  try {
    await checkAdminAccess();

    const db = getDb();

    const [projectsResult, postsResult, commentsResult, likesResult] =
      await Promise.all([
        db
          .select({ value: count() })
          .from(projects)
          .where(eq(projects.authorId, userId)),
        db
          .select({ value: count() })
          .from(posts)
          .where(eq(posts.authorId, userId)),
        db
          .select({ value: count() })
          .from(comments)
          .where(eq(comments.userId, userId)),
        db
          .select({ value: count() })
          .from(likes)
          .where(eq(likes.userId, userId)),
      ]);

    return {
      success: true,
      stats: {
        projects_count: projectsResult[0]?.value || 0,
        posts_count: postsResult[0]?.value || 0,
        comments_count: commentsResult[0]?.value || 0,
        likes_received: likesResult[0]?.value || 0,
      },
    };
  } catch (error) {
    console.error("Get user stats error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load user stats",
    };
  }
}
