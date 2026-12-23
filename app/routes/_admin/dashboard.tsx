import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import AdminManagementPage from "@/app/(admin)/dashboard/boards/admin-management/page";
import Analytics from "@/app/(admin)/dashboard/boards/analytics";
import BlogPage from "@/app/(admin)/dashboard/boards/blog/page";
import CommentsPage from "@/app/(admin)/dashboard/boards/comments/page";
import EventsApproval from "@/app/(admin)/dashboard/boards/events-approval/page";
import Overview from "@/app/(admin)/dashboard/boards/overview";
import ProjectsPage from "@/app/(admin)/dashboard/boards/projects/page";
import TestimonialsPage from "@/app/(admin)/dashboard/boards/testimonials/page";
import UsersPage from "@/app/(admin)/dashboard/boards/users/page";
import VideosPage from "@/app/(admin)/dashboard/boards/videos/page";
import type { DashboardBoardData } from "@/app/(admin)/dashboard/dashboard-data";
import { loadDashboardBoardData } from "@/app/(admin)/dashboard/dashboard-data";
import {
  DEFAULT_DASHBOARD_DAYS,
  dashboardSearchSchema,
} from "@/app/(admin)/dashboard/dashboard-search";
import { Header } from "@/components/admin-panel/header";
import type { DashboardTabValue } from "@/lib/admin/dashboard-tabs";
import {
  canAccessDashboardTab,
  DASHBOARD_TAB_VALUES,
  DEFAULT_DASHBOARD_TAB,
  defaultDashboardTabForRole,
  resolveDashboardTab,
} from "@/lib/admin/dashboard-tabs";

const TAB_TITLES: Record<DashboardTabValue, string> = {
  overview: "Overview",
  analytics: "Analytics",
  "events-approval": "Events",
  testimonials: "Testimonials",
  projects: "Projects",
  blog: "Blog",
  users: "Users",
  "admin-management": "Admin management",
  comments: "Comments",
  videos: "Homepage videos",
};

function DashboardTabPanel({ boardData }: { boardData: DashboardBoardData }) {
  switch (boardData.kind) {
    case "overview":
      return <Overview data={boardData} />;
    case "analytics":
      return <Analytics data={boardData} />;
    case "videos":
      return <VideosPage error={boardData.error} videos={boardData.videos} />;
    case "events-approval":
      return (
        <EventsApproval error={boardData.error} events={boardData.events} />
      );
    case "testimonials":
      return (
        <TestimonialsPage
          error={boardData.error}
          status={boardData.status}
          testimonials={boardData.testimonials}
        />
      );
    case "projects":
      return (
        <ProjectsPage
          categories={boardData.categories}
          error={boardData.error}
          page={boardData.page}
          projects={boardData.projects}
          totalCount={boardData.totalCount}
        />
      );
    case "blog":
      return (
        <BlogPage
          error={boardData.error}
          page={boardData.page}
          posts={boardData.posts}
          tags={boardData.tags}
          totalCount={boardData.totalCount}
        />
      );
    case "users":
      return (
        <UsersPage
          error={boardData.error}
          page={boardData.page}
          totalCount={boardData.totalCount}
          users={boardData.users}
        />
      );
    case "admin-management":
      return <AdminManagementPage result={boardData.result} />;
    case "comments":
      return (
        <CommentsPage
          error={boardData.error}
          page={boardData.page}
          reports={boardData.reports}
          totalCount={boardData.totalCount}
        />
      );
    default: {
      // Compile-time check: a new board kind without a case fails tsc here.
      const unhandled: never = boardData;
      return unhandled;
    }
  }
}

/**
 * Server-only board data fetching. Wrapped in `createServerFn` so the
 * server-only data loaders never execute (or get bundled) on the client when
 * the loader re-runs during client-side navigation. Each data action enforces
 * its own role guard; the tab check in the loader below is only a UI gate.
 */
const loadAdminBoardData = createServerFn({ method: "GET" })
  .validator(
    z.object({
      tab: z.enum(DASHBOARD_TAB_VALUES),
      search: dashboardSearchSchema,
    })
  )
  .handler(async ({ data }) => loadDashboardBoardData(data.tab, data.search));

export const Route = createFileRoute("/_admin/dashboard")({
  validateSearch: dashboardSearchSchema,
  // The default range stays out of the URL, like every other default.
  search: {
    middlewares: [stripSearchParams({ days: DEFAULT_DASHBOARD_DAYS })],
  },
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ deps: { search }, context }) => {
    // Admins may open every board; moderators only the moderation boards. A
    // board the viewer cannot open redirects to their default board.
    const { role } = context.user;
    const activeTab = resolveDashboardTab(search.tab);
    if (!canAccessDashboardTab(role, activeTab)) {
      const fallback = defaultDashboardTabForRole(role);
      throw redirect({
        to: "/dashboard",
        search: fallback === DEFAULT_DASHBOARD_TAB ? {} : { tab: fallback },
      });
    }
    const boardData = await loadAdminBoardData({
      data: { tab: activeTab, search },
    });
    return { activeTab, boardData };
  },
  component: AdminDashboardRoute,
});

function AdminDashboardRoute() {
  const { activeTab, boardData } = Route.useLoaderData();

  return (
    <>
      <Header />

      <div className="space-y-4 p-4" suppressHydrationWarning>
        <div className="mb-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {TAB_TITLES[activeTab]}
          </h1>
        </div>
        <DashboardTabPanel boardData={boardData} />
      </div>
    </>
  );
}
