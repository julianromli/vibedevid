import { asc, count, eq, ilike, inArray, or } from "drizzle-orm";
import { USER_ROLE } from "@/lib/auth/roles";
import { getDb } from "@/lib/db";
import { containsPattern } from "@/lib/db/like-pattern";
import { authUser, users } from "@/lib/db/schema";
import { requireAdminUser } from "@/lib/server/auth";
import { RoleSchema, UserIdSchema } from "./schemas";

export interface PrivilegedUser {
  avatar_url: string | null;
  display_name: string;
  email: string;
  id: string;
  is_current_user: boolean;
  joined_at: string;
  role: number;
  username: string;
}

export interface PrivilegedUsersResult {
  adminCount?: number;
  currentUserId?: string;
  error?: string;
  moderatorCount?: number;
  success: boolean;
  users?: PrivilegedUser[];
}

interface UserSearchResult {
  error?: string;
  success: boolean;
  users?: Array<{
    id: string;
    username: string;
    display_name: string;
    email: string;
    avatar_url: string | null;
    role: number;
  }>;
}

export async function getPrivilegedUsers(): Promise<PrivilegedUsersResult> {
  try {
    const { id: userId } = await requireAdminUser();
    const db = getDb();

    const rows = await db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        role: users.role,
        joinedAt: users.joinedAt,
        email: authUser.email,
      })
      .from(users)
      .leftJoin(authUser, eq(authUser.id, users.id))
      .where(inArray(users.role, [USER_ROLE.ADMIN, USER_ROLE.MODERATOR]))
      .orderBy(asc(users.role), asc(users.joinedAt));

    const formatted: PrivilegedUser[] = rows.map((row) => ({
      id: row.id,
      username: row.username,
      display_name: row.displayName,
      email: row.email || "",
      avatar_url: row.avatarUrl,
      role: row.role ?? USER_ROLE.USER,
      joined_at: row.joinedAt?.toISOString() ?? "",
      is_current_user: row.id === userId,
    }));

    return {
      success: true,
      users: formatted,
      adminCount: formatted.filter((u) => u.role === USER_ROLE.ADMIN).length,
      moderatorCount: formatted.filter((u) => u.role === USER_ROLE.MODERATOR)
        .length,
      currentUserId: userId,
    };
  } catch (error) {
    console.error("Get privileged users error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load admin users",
    };
  }
}

export async function searchUsersForAdminGrant(
  query: string
): Promise<UserSearchResult> {
  try {
    await requireAdminUser();

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return { success: true, users: [] };
    }

    const pattern = containsPattern(trimmed);
    const db = getDb();
    const rows = await db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        role: users.role,
        email: authUser.email,
      })
      .from(users)
      .leftJoin(authUser, eq(authUser.id, users.id))
      .where(
        or(
          ilike(users.username, pattern),
          ilike(users.displayName, pattern),
          ilike(authUser.email, pattern)
        )
      )
      .orderBy(asc(users.displayName))
      .limit(20);

    return {
      success: true,
      users: rows.map((row) => ({
        id: row.id,
        username: row.username,
        display_name: row.displayName,
        email: row.email || "",
        avatar_url: row.avatarUrl,
        role: row.role ?? USER_ROLE.USER,
      })),
    };
  } catch (error) {
    console.error("Search users for admin grant error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to search users",
    };
  }
}

async function countAdmins() {
  const db = getDb();
  const [result] = await db
    .select({ value: count() })
    .from(users)
    .where(eq(users.role, USER_ROLE.ADMIN));
  return result?.value || 0;
}

export async function setPrivilegedUserRole(
  userId: string,
  role: number
): Promise<{ success: boolean; error?: string }> {
  try {
    const parsedUserId = UserIdSchema.parse(userId);
    const parsedRole = RoleSchema.parse(role);
    const { id: currentUserId } = await requireAdminUser();
    const db = getDb();

    const [targetUser] = await db
      .select({
        id: users.id,
        role: users.role,
        username: users.username,
        displayName: users.displayName,
      })
      .from(users)
      .where(eq(users.id, parsedUserId))
      .limit(1);

    if (!targetUser) {
      return { success: false, error: "User not found" };
    }

    const currentRole = targetUser.role ?? USER_ROLE.USER;
    const isDemotingAdmin =
      currentRole === USER_ROLE.ADMIN && parsedRole !== USER_ROLE.ADMIN;

    if (isDemotingAdmin) {
      if (parsedUserId === currentUserId) {
        return {
          success: false,
          error: "You cannot remove your own admin access",
        };
      }

      const adminCount = await countAdmins();
      if (adminCount <= 1) {
        return {
          success: false,
          error: "Cannot remove the last admin on the platform",
        };
      }
    }

    await db
      .update(users)
      .set({ role: parsedRole, updatedAt: new Date() })
      .where(eq(users.id, parsedUserId));

    return { success: true };
  } catch (error) {
    console.error("Set privileged user role error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update role",
    };
  }
}

export function grantAdminAccess(userId: string) {
  return setPrivilegedUserRole(userId, USER_ROLE.ADMIN);
}

export function grantModeratorAccess(userId: string) {
  return setPrivilegedUserRole(userId, USER_ROLE.MODERATOR);
}

export function revokePrivilegedAccess(userId: string) {
  return setPrivilegedUserRole(userId, USER_ROLE.USER);
}
