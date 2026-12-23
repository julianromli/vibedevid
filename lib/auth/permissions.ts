import { getRequest } from "@tanstack/react-start/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { USER_ROLE } from "./roles";

export { USER_ROLE } from "./roles";

export function isAdminOrModerator(role: number | null | undefined): boolean {
  return role === USER_ROLE.ADMIN || role === USER_ROLE.MODERATOR;
}

async function queryUserRole(userId: string): Promise<number | null> {
  const db = getDb();
  const [row] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row?.role ?? null;
}

/**
 * Request-scoped role cache. The admin dashboard loader runs several
 * analytics actions in one request and each one checks the role, so without
 * this every load repeats the same `users.role` query. Keyed on the
 * per-request `Request` object like `sessionCache` in lib/server/auth.ts, so
 * nothing leaks across requests. A role changed later in the same request is
 * not seen; every server function call is its own request.
 */
const roleCache = new WeakMap<Request, Map<string, Promise<number | null>>>();

export function getUserRole(userId: string): Promise<number | null> {
  let request: Request | undefined;
  try {
    request = getRequest();
  } catch {
    request = undefined;
  }
  if (!request) {
    // Outside a request (scripts, tests): no cache.
    return queryUserRole(userId);
  }

  const roles =
    roleCache.get(request) ?? new Map<string, Promise<number | null>>();
  roleCache.set(request, roles);
  const cached = roles.get(userId);
  if (cached) {
    return cached;
  }

  const pending = queryUserRole(userId);
  roles.set(userId, pending);
  // Do not keep a failed lookup: a later check in this request retries.
  pending.catch(() => roles.delete(userId));
  return pending;
}

export async function requireAdminOrModerator(userId: string): Promise<void> {
  const role = await getUserRole(userId);
  if (!isAdminOrModerator(role)) {
    throw new Error("Unauthorized: admin or moderator access required");
  }
}

export async function requireAdmin(userId: string): Promise<void> {
  const role = await getUserRole(userId);
  if (role !== USER_ROLE.ADMIN) {
    throw new Error("Unauthorized: admin access required");
  }
}
