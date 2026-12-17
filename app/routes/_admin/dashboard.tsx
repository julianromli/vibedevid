import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { Suspense } from "react";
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
import {
  DashboardContent,
  DashboardContentFallback,
} from "@/app/(admin)/dashboard/components/dashboard-tabs";
import type { DashboardBoardData } from "@/app/(admin)/dashboard/dashboard-data";
import { loadDashboardBoardData } from "@/app/(admin)/dashboard/dashboard-data";
import { Header } from "@/components/admin-panel/header";
import type { DashboardTabValue } from "@/lib/admin/dashboard-tabs";
import { resolveDashboardTab } from "@/lib/admin/dashboard-tabs";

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
};

function DashboardTabPanel({
  tab,
  boardData,
}: {
  tab: DashboardTabValue;
  boardData: DashboardBoardData;
}) {
  switch (boardData.kind) {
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
    // overview and analytics load their own data client-side; the tab alone
    // distinguishes them.
    case "client-fetched":
      return tab === "analytics" ? <Analytics /> : <Overview />;
    default: {
      // Compile-time check: a new board kind without a case fails tsc here.
      const unhandled: never = boardData;
      return unhandled;
    }
  }
}

const dashboardSearchSchema = z.object({
  tab: z.string().optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  role: z.string().optional().catch(undefined),
  status: z.string().optional().catch(undefined),
  page: z.string().optional().catch(undefined),
  category: z.string().optional().catch(undefined),
});

type DashboardSearch = z.infer<typeof dashboardSearchSchema>;

/**
 * Server-only admin board data fetching. Wrapped in `createServerFn` so the
 * server-only data loaders never execute (or get bundled) on the client when
 * the loader re-runs during client-side navigation.
 */
const loadAdminDashboardData = createServerFn({ method: "GET" })
  .validator(dashboardSearchSchema)
  .handler(async ({ data: search }) => {
    const activeTab = resolveDashboardTab(search.tab);
    const boardData = await loadDashboardBoardData(activeTab, search);
    return { activeTab, boardData };
  });

export const Route = createFileRoute("/_admin/dashboard")({
  validateSearch: (search: Record<string, unknown>): DashboardSearch =>
    dashboardSearchSchema.parse(search),
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ deps }) => loadAdminDashboardData({ data: deps.search }),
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
        <Suspense fallback={<DashboardContentFallback />}>
          <DashboardContent>
            <DashboardTabPanel boardData={boardData} tab={activeTab} />
          </DashboardContent>
        </Suspense>
      </div>
    </>
  );
}
