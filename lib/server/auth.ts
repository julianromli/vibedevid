import { getRequest, getRequestHeaders } from "@tanstack/react-start/server";
import { eq, lt } from "drizzle-orm";
import { requireAdmin, requireAdminOrModerator } from "@/lib/auth/permissions";
import { getAuth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import { authSession, authVerification, users } from "@/lib/db/schema";

type ServerSession = Awaited<
  ReturnType<ReturnType<typeof getAuth>["api"]["getSession"]>
>;

/**
 * Request-scoped cache for the resolved session. The homepage (and most pages)
 * resolve the session multiple times per request — root `beforeLoad`, route
 * loaders, and server functions all call
 * `getServerSession()`. Each call is an auth roundtrip, so on Cloudflare Workers
 * the duplicates add up to hundreds of ms of server response time.
 *
 * We key the cache on the per-request `Request` object (stable within a request,
 * garbage-collected after), so there is no cross-request leakage. Callers that
 * pass explicit `requestHeaders` bypass the cache, since they intentionally
 * resolve a session for a different header set.
 */
const sessionCache = new WeakMap<Request, Promise<ServerSession>>();
const AUTH_CLEANUP_INTERVAL_MS = 10 * 60 * 1000;
let lastAuthCleanupAt = 0;

async function cleanupExpiredAuthRows() {
  const now = Date.now();
  if (now - lastAuthCleanupAt < AUTH_CLEANUP_INTERVAL_MS) {
    return;
  }
  lastAuthCleanupAt = now;

  try {
    const db = getDb();
    const expiredBefore = new Date();
    await Promise.all([
      db.delete(authSession).where(lt(authSession.expiresAt, expiredBefore)),
      db
        .delete(authVerification)
        .where(lt(authVerification.expiresAt, expiredBefore)),
    ]);
  } catch (error) {
    console.error("Expired auth cleanup failed:", error);
  }
}

function resolveSession(headers: Headers): Promise<ServerSession> {
  const auth = getAuth();
  return auth.api.getSession({ headers });
}

// biome-ignore lint/suspicious/useAwait: keeps sync throws (getAuth, getRequestHeaders) as rejections for callers
export async function getServerSession(requestHeaders?: Headers) {
  void cleanupExpiredAuthRows();

  if (requestHeaders) {
    return resolveSession(requestHeaders);
  }

  let request: Request | undefined;
  try {
    request = getRequest();
  } catch {
    request = undefined;
  }

  if (!request) {
    // Outside a request context (should not happen server-side) — resolve directly.
    return resolveSession(getRequestHeaders());
  }

  const cached = sessionCache.get(request);
  if (cached) {
    return cached;
  }

  const pending = resolveSession(getRequestHeaders());
  sessionCache.set(request, pending);
  return pending;
}

/**
 * The signed-in user's profile, or null when signed out. The `users` row is
 * created by the `create_profile_for_auth_user` DB trigger
 * (scripts/migrations/10_email_otp_signup_trigger.sql), so a missing row means
 * there is no usable profile.
 */
export async function getCurrentUser() {
  const session = await getServerSession();
  if (!session?.user) {
    return null;
  }

  const db = getDb();
  const [profile] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  if (!profile) {
    return null;
  }

  const avatar = profile.avatarUrl || "/placeholder.svg";
  return {
    id: profile.id,
    name: profile.displayName,
    displayName: profile.displayName,
    email: session.user.email,
    avatar,
    avatar_url: avatar,
    username: profile.username,
    role: profile.role,
  };
}

export async function requireUser() {
  const session = await getServerSession();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
  return session.user;
}

/** Signed-in admin, or throws. Returns the session user. */
export async function requireAdminUser() {
  const user = await requireUser();
  await requireAdmin(user.id);
  return user;
}

/** Signed-in admin or moderator, or throws. Returns the session user. */
export async function requireStaffUser() {
  const user = await requireUser();
  await requireAdminOrModerator(user.id);
  return user;
}
