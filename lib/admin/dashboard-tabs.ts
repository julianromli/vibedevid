import { USER_ROLE } from "@/lib/auth/roles";

export const DASHBOARD_TAB_VALUES = [
  "overview",
  "analytics",
  "events-approval",
  "testimonials",
  "projects",
  "blog",
  "users",
  "admin-management",
  "comments",
  "videos",
] as const;

export type DashboardTabValue = (typeof DASHBOARD_TAB_VALUES)[number];

export const DEFAULT_DASHBOARD_TAB: DashboardTabValue = "overview";

/**
 * Boards a moderator may open: the moderation queues and homepage videos.
 * Every other board is admin-only (and its data actions also require admin
 * server-side).
 */
export const MODERATOR_DASHBOARD_TABS = [
  "events-approval",
  "testimonials",
  "comments",
  "videos",
] as const satisfies readonly DashboardTabValue[];

/** Landing board for moderators, who cannot open the overview. */
export const MODERATOR_DEFAULT_DASHBOARD_TAB: DashboardTabValue =
  "events-approval";

/** Whether `role` (USER_ROLE id) may open the dashboard at all. */
export function canAccessDashboard(role: number | null | undefined): boolean {
  return role === USER_ROLE.ADMIN || role === USER_ROLE.MODERATOR;
}

/** Whether `role` may open board `tab`. Admins see every board. */
export function canAccessDashboardTab(
  role: number | null | undefined,
  tab: DashboardTabValue
): boolean {
  if (role === USER_ROLE.ADMIN) {
    return true;
  }
  if (role === USER_ROLE.MODERATOR) {
    return (MODERATOR_DASHBOARD_TABS as readonly string[]).includes(tab);
  }
  return false;
}

/** Board to land on when `role` opens /dashboard or a board it cannot see. */
export function defaultDashboardTabForRole(
  role: number | null | undefined
): DashboardTabValue {
  return role === USER_ROLE.ADMIN
    ? DEFAULT_DASHBOARD_TAB
    : MODERATOR_DEFAULT_DASHBOARD_TAB;
}

export function isDashboardTabValue(
  value: string | null | undefined
): value is DashboardTabValue {
  return (
    typeof value === "string" &&
    (DASHBOARD_TAB_VALUES as readonly string[]).includes(value)
  );
}

export function resolveDashboardTab(
  tab: string | null | undefined
): DashboardTabValue {
  return isDashboardTabValue(tab) ? tab : DEFAULT_DASHBOARD_TAB;
}

/** Tab-only URL used when switching tabs (drops board filters/pagination). */
export function buildDashboardTabHref(pathname: string, tab: string): string {
  const resolved = resolveDashboardTab(tab);
  if (resolved === DEFAULT_DASHBOARD_TAB) {
    return pathname;
  }
  return `${pathname}?tab=${resolved}`;
}
