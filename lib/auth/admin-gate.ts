import { redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { canAccessDashboard } from "@/lib/admin/dashboard-tabs";
import { USER_ROLE } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/server/auth";

export const ROLES = {
  ADMIN: USER_ROLE.ADMIN,
  MODERATOR: USER_ROLE.MODERATOR,
  USER: USER_ROLE.USER,
} as const;

/**
 * Server-only staff gate for the dashboard and the video manager: admins and
 * moderators pass, everyone else is redirected. Which boards a moderator sees
 * is decided per tab (lib/admin/dashboard-tabs.ts); admin-only data actions
 * still call requireAdmin themselves.
 *
 * Wrapped in `createServerFn` so the server-only auth helpers never execute
 * (or get bundled) on the client when `beforeLoad` re-runs during client-side
 * navigation.
 */
export const resolveStaffUser = createServerFn({ method: "GET" }).handler(
  async () => {
    const user = await getCurrentUser();

    if (!user) {
      throw redirect({ to: "/user/auth" });
    }

    if (!canAccessDashboard(user.role)) {
      throw redirect({ to: "/" });
    }

    return { user };
  }
);
