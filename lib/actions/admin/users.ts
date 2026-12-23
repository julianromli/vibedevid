import type { SQL } from "drizzle-orm";
import { and, count, desc, eq, ilike, inArray, isNull, or } from "drizzle-orm";
import { USER_ROLE } from "@/lib/auth/roles";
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
import { requireAdminUser } from "@/lib/server/auth";
import { setPrivilegedUserRole } from "./admins";
import { DEFAULT_PAGE_SIZE } from "./schemas";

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

function buildUserFilterConditions(filters: UserFilters): (SQL | undefined)[] {
  const conditions: (SQL | undefined)[] = [];

  if (filters.role && filters.role !== "all") {
    const roleMap: Record<string, number> = {
      admin: USER_ROLE.ADMIN,
      moderator: USER_ROLE.MODERATOR,
      user: USER_ROLE.USER,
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

function countsByUserId(
  rows: { userId: string | null; total: number }[]
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    if (row.userId !== null) {
      counts[row.userId] = Number(row.total) || 0;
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
    await requireAdminUser();

    const db = getDb();
    const conditions = buildUserFilterConditions(filters);
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * pageSize;

    const [totalResult, userRows] = await Promise.all([
      db.select({ value: count() }).from(users).where(whereClause),
      db
        .select({ user: users, email: authUser.email })
        .from(users)
        .leftJoin(authUser, eq(authUser.id, users.id))
        .where(whereClause)
        .orderBy(desc(users.joinedAt))
        .limit(pageSize)
        .offset(offset),
    ]);

    const userIds = userRows.map((row) => row.user.id);

    const emptyCounts: { userId: string | null; total: number }[] = [];
    const [projectRows, postRows, commentRows, likeRows] =
      userIds.length > 0
        ? await Promise.all([
            db
              .select({ userId: projects.authorId, total: count() })
              .from(projects)
              .where(inArray(projects.authorId, userIds))
              .groupBy(projects.authorId),
            db
              .select({ userId: posts.authorId, total: count() })
              .from(posts)
              .where(inArray(posts.authorId, userIds))
              .groupBy(posts.authorId),
            db
              .select({ userId: comments.userId, total: count() })
              .from(comments)
              .where(inArray(comments.userId, userIds))
              .groupBy(comments.userId),
            db
              // Likes *received*: likes on projects this user authored.
              .select({ userId: projects.authorId, total: count() })
              .from(likes)
              .innerJoin(projects, eq(likes.projectId, projects.id))
              .where(inArray(projects.authorId, userIds))
              .groupBy(projects.authorId),
          ])
        : [emptyCounts, emptyCounts, emptyCounts, emptyCounts];

    const projectsCount = countsByUserId(projectRows);
    const postsCount = countsByUserId(postRows);
    const commentsCount = countsByUserId(commentRows);
    const likesCount = countsByUserId(likeRows);

    const formattedUsers: AdminUser[] = userRows.map((row) => {
      const mapped = toUserProfile(row.user);
      return {
        id: mapped.id,
        username: mapped.username,
        display_name: mapped.displayName,
        email: row.email || "",
        bio: mapped.bio,
        avatar_url: mapped.avatarUrl,
        location: mapped.location,
        website: mapped.website,
        github_url: mapped.githubUrl,
        twitter_url: mapped.twitterUrl,
        // Not `|| 2`: USER_ROLE.ADMIN is 0, which showed every admin as a user.
        role: mapped.role,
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
  // Same path as the admin-management board, so the self-demotion and
  // last-admin guards apply here too.
  return await setPrivilegedUserRole(userId, role);
}

export async function suspendUser(
  userId: string,
  suspended: boolean,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdminUser();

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
