import { redirect } from "@tanstack/react-router";
import { getPrivilegedUsers } from "@/lib/actions/admin/admins";
import { getReportedComments } from "@/lib/actions/admin/comments";
import { getAllPosts, getAllTags } from "@/lib/actions/admin/posts";
import {
  getAllProjects,
  getProjectCategories,
} from "@/lib/actions/admin/projects";
import { getAllUsers } from "@/lib/actions/admin/users";
import { getPendingEvents } from "@/lib/actions/events";
import type { AdminTestimonialsFilter } from "@/lib/actions/testimonials";
import { listAdminTestimonials } from "@/lib/actions/testimonials";
import type { DashboardTabValue } from "@/lib/admin/dashboard-tabs";
import {
  canAccessDashboard,
  canAccessDashboardTab,
  DEFAULT_DASHBOARD_TAB,
  defaultDashboardTabForRole,
  resolveDashboardTab,
} from "@/lib/admin/dashboard-tabs";
import { getUserRole } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/server/auth";
import { isTestimonialStatus } from "@/lib/testimonial-form-utils";

type ProjectsResult = Awaited<ReturnType<typeof getAllProjects>>;
type CategoriesResult = Awaited<ReturnType<typeof getProjectCategories>>;
type PostsResult = Awaited<ReturnType<typeof getAllPosts>>;
type TagsResult = Awaited<ReturnType<typeof getAllTags>>;
type UsersResult = Awaited<ReturnType<typeof getAllUsers>>;
type ReportsResult = Awaited<ReturnType<typeof getReportedComments>>;
type PendingEventsResult = Awaited<ReturnType<typeof getPendingEvents>>;
type TestimonialsResult = Awaited<ReturnType<typeof listAdminTestimonials>>;
type PrivilegedResult = Awaited<ReturnType<typeof getPrivilegedUsers>>;

/**
 * One payload member per board tab. The `kind` discriminator lets the route's
 * panel exhaustively narrow without spreading `any`.
 *
 * `client-fetched` covers overview/analytics — those boards load their own
 * data client-side and receive no server payload.
 */
export type DashboardBoardData =
  | { kind: "client-fetched" }
  | {
      kind: "projects";
      projects: ProjectsResult["projects"];
      totalCount: ProjectsResult["totalCount"];
      error?: ProjectsResult["error"];
      categories: CategoriesResult["categories"];
      page: number;
    }
  | {
      kind: "blog";
      posts: PostsResult["posts"];
      totalCount: PostsResult["totalCount"];
      error?: PostsResult["error"];
      tags: TagsResult["tags"];
      page: number;
    }
  | {
      kind: "users";
      users: UsersResult["users"];
      totalCount: UsersResult["totalCount"];
      error?: UsersResult["error"];
      page: number;
    }
  | {
      kind: "comments";
      reports: ReportsResult["reports"];
      totalCount: ReportsResult["totalCount"];
      error?: ReportsResult["error"];
      page: number;
    }
  | {
      kind: "events-approval";
      events: PendingEventsResult["events"];
      error?: PendingEventsResult["error"];
    }
  | {
      kind: "testimonials";
      testimonials: TestimonialsResult["testimonials"];
      error?: TestimonialsResult["error"];
      status: AdminTestimonialsFilter;
    }
  | {
      kind: "admin-management";
      result: PrivilegedResult;
    };

export interface DashboardSearchParams {
  category?: string;
  page?: string;
  role?: string;
  search?: string;
  status?: string;
  tab?: string;
}

function parsePage(page?: string): number {
  return page ? Number.parseInt(page, 10) || 1 : 1;
}

/**
 * Fetch the data needed to render a single admin dashboard board, based on
 * the active tab and the current search params. Runs server-side from the
 * route loader.
 */
export async function loadDashboardBoardData(
  tab: DashboardTabValue,
  search: DashboardSearchParams
): Promise<DashboardBoardData> {
  const page = parsePage(search.page);

  switch (tab) {
    case "projects": {
      const [{ projects, totalCount, error }, { categories }] =
        await Promise.all([
          getAllProjects(
            {
              status: search.status as
                | "all"
                | "featured"
                | "regular"
                | undefined,
              category: search.category,
              search: search.search,
            },
            page,
            20
          ),
          getProjectCategories(),
        ]);
      return {
        kind: "projects",
        projects,
        totalCount,
        error,
        categories,
        page,
      };
    }
    case "blog": {
      const [{ posts, totalCount, error }, { tags }] = await Promise.all([
        getAllPosts(
          {
            status: search.status as
              | "all"
              | "draft"
              | "published"
              | "archived"
              | undefined,
            search: search.search,
          },
          page,
          20
        ),
        getAllTags(),
      ]);
      return { kind: "blog", posts, totalCount, error, tags, page };
    }
    case "users": {
      const { users, totalCount, error } = await getAllUsers(
        {
          search: search.search,
          role: search.role as
            | "all"
            | "admin"
            | "moderator"
            | "user"
            | undefined,
          status: search.status as "all" | "active" | "suspended" | undefined,
        },
        page,
        20
      );
      return { kind: "users", users, totalCount, error, page };
    }
    case "comments": {
      const { reports, totalCount, error } = await getReportedComments(
        {
          status: search.status as
            | "all"
            | "pending"
            | "reviewed"
            | "dismissed"
            | undefined,
        },
        page,
        20
      );
      return { kind: "comments", reports, totalCount, error, page };
    }
    case "events-approval": {
      const { events, error } = await getPendingEvents();
      return { kind: "events-approval", events, error };
    }
    case "testimonials": {
      const status: AdminTestimonialsFilter =
        search.status === "all" || isTestimonialStatus(search.status)
          ? search.status
          : "pending";
      const { testimonials, error } = await listAdminTestimonials(status);
      return { kind: "testimonials", testimonials, error, status };
    }
    case "admin-management": {
      const result = await getPrivilegedUsers();
      return { kind: "admin-management", result };
    }
    default:
      return { kind: "client-fetched" };
  }
}

/**
 * Resolve the board the signed-in viewer asked for and load its data.
 * Admins may open every board; moderators only the moderation boards. A
 * board the viewer cannot open redirects to their default board, and a
 * viewer who is neither admin nor moderator is sent home. This is a UI gate:
 * admin-only data actions also enforce requireAdmin themselves.
 */
export async function loadDashboardForViewer(
  search: DashboardSearchParams
): Promise<{ activeTab: DashboardTabValue; boardData: DashboardBoardData }> {
  const user = await requireUser();
  const role = await getUserRole(user.id);
  if (!canAccessDashboard(role)) {
    throw redirect({ to: "/" });
  }

  const activeTab = resolveDashboardTab(search.tab);
  if (!canAccessDashboardTab(role, activeTab)) {
    const fallback = defaultDashboardTabForRole(role);
    throw redirect({
      to: "/dashboard",
      search: fallback === DEFAULT_DASHBOARD_TAB ? {} : { tab: fallback },
    });
  }

  const boardData = await loadDashboardBoardData(activeTab, search);
  return { activeTab, boardData };
}
