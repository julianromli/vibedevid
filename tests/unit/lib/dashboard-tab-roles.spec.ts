import { describe, expect, it } from "vite-plus/test";
import { getSidebarNavGroups } from "@/components/admin-panel/data/sidebar-data";
import {
  canAccessDashboard,
  canAccessDashboardTab,
  DASHBOARD_TAB_VALUES,
  defaultDashboardTabForRole,
  MODERATOR_DASHBOARD_TABS,
} from "@/lib/admin/dashboard-tabs";
import { USER_ROLE } from "@/lib/auth/roles";

function sidebarUrls(role: number | null): string[] {
  return getSidebarNavGroups(role).flatMap((group) =>
    group.items.flatMap((item) =>
      item.items ? item.items.map((sub) => sub.url) : [item.url]
    )
  );
}

describe("dashboard tab access by role", () => {
  it("lets admins and moderators into the dashboard, nobody else", () => {
    expect(canAccessDashboard(USER_ROLE.ADMIN)).toBe(true);
    expect(canAccessDashboard(USER_ROLE.MODERATOR)).toBe(true);
    expect(canAccessDashboard(USER_ROLE.USER)).toBe(false);
    expect(canAccessDashboard(null)).toBe(false);
  });

  it("gives admins every board", () => {
    for (const tab of DASHBOARD_TAB_VALUES) {
      expect(canAccessDashboardTab(USER_ROLE.ADMIN, tab)).toBe(true);
    }
  });

  it("gives moderators only the moderation boards", () => {
    const allowed = DASHBOARD_TAB_VALUES.filter((tab) =>
      canAccessDashboardTab(USER_ROLE.MODERATOR, tab)
    );
    expect(allowed.sort()).toEqual([...MODERATOR_DASHBOARD_TABS].sort());
    expect(canAccessDashboardTab(USER_ROLE.MODERATOR, "users")).toBe(false);
    expect(canAccessDashboardTab(USER_ROLE.MODERATOR, "overview")).toBe(false);
  });

  it("lands moderators on a board they can open", () => {
    expect(defaultDashboardTabForRole(USER_ROLE.ADMIN)).toBe("overview");
    const moderatorTab = defaultDashboardTabForRole(USER_ROLE.MODERATOR);
    expect(canAccessDashboardTab(USER_ROLE.MODERATOR, moderatorTab)).toBe(true);
  });
});

describe("getSidebarNavGroups", () => {
  it("shows admins every link", () => {
    expect(sidebarUrls(USER_ROLE.ADMIN)).toContain("/dashboard");
    expect(sidebarUrls(USER_ROLE.ADMIN)).toContain("/dashboard?tab=users");
  });

  it("shows moderators only moderation and homepage-video links", () => {
    expect(sidebarUrls(USER_ROLE.MODERATOR).sort()).toEqual(
      [
        "/dashboard?tab=comments",
        "/dashboard?tab=events-approval",
        "/dashboard?tab=testimonials",
        "/dashboard?tab=videos",
      ].sort()
    );
  });
});
