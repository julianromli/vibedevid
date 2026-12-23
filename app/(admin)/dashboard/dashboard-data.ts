import { z } from "zod";
import { getPrivilegedUsers } from "@/lib/actions/admin/admins";
import { getReportedComments } from "@/lib/actions/admin/comments";
import { getAllPosts, getAllTags } from "@/lib/actions/admin/posts";
import {
  getAllProjects,
  getProjectCategories,
} from "@/lib/actions/admin/projects";
import { getAllUsers } from "@/lib/actions/admin/users";
import { listVibeVideos } from "@/lib/actions/admin/vibe-videos";
import type {
  CategoryCount,
  CommunityHealthCounts,
  ContentGrowthPoint,
  PlatformStats,
  RoleCount,
  StatusCount,
  TrendingItem,
} from "@/lib/actions/analytics";
import {
  getAnalyticsTimeSeries,
  getCommunityHealthCounts,
  getContentGrowthTimeSeries,
  getMostViewedPosts,
  getMostViewedProjects,
  getPeriodSignupStats,
  getPlatformStats,
  getPostsByStatus,
  getProjectsByCategory,
  getUsersByRole,
} from "@/lib/actions/analytics";
import { getPendingEvents } from "@/lib/actions/events";
import type { AdminTestimonialsFilter } from "@/lib/actions/testimonials";
import { listAdminTestimonials } from "@/lib/actions/testimonials";
import type { DashboardTabValue } from "@/lib/admin/dashboard-tabs";
import { isTestimonialStatus } from "@/lib/testimonial-form-utils";
import type { DashboardSearch } from "./dashboard-search";
import { DEFAULT_DASHBOARD_DAYS } from "./dashboard-search";

type ProjectsResult = Awaited<ReturnType<typeof getAllProjects>>;
type CategoriesResult = Awaited<ReturnType<typeof getProjectCategories>>;
type PostsResult = Awaited<ReturnType<typeof getAllPosts>>;
type TagsResult = Awaited<ReturnType<typeof getAllTags>>;
type UsersResult = Awaited<ReturnType<typeof getAllUsers>>;
type ReportsResult = Awaited<ReturnType<typeof getReportedComments>>;
type PendingEventsResult = Awaited<ReturnType<typeof getPendingEvents>>;
type TestimonialsResult = Awaited<ReturnType<typeof listAdminTestimonials>>;
type PrivilegedResult = Awaited<ReturnType<typeof getPrivilegedUsers>>;
type VideosResult = Awaited<ReturnType<typeof listVibeVideos>>;

/** One day of views, likes and comments ("YYYY-MM-DD" date). */
export interface EngagementPoint {
  comments: number;
  date: string;
  likes: number;
  views: number;
}

/**
 * One payload member per board tab. The `kind` discriminator lets the route's
 * panel exhaustively narrow without spreading `any`.
 */
export type DashboardBoardData =
  | {
      kind: "overview";
      days: number;
      stats: PlatformStats | null;
      timeSeries: EngagementPoint[];
      topProjects: TrendingItem[];
      topPosts: TrendingItem[];
    }
  | {
      kind: "analytics";
      days: number;
      periodStats: {
        new_users: number;
        new_projects: number;
        new_posts: number;
      };
      contentGrowth: ContentGrowthPoint[];
      engagement: EngagementPoint[];
      categories: CategoryCount[];
      roles: RoleCount[];
      postStatuses: StatusCount[];
      health: CommunityHealthCounts | null;
      error?: string;
    }
  | {
      kind: "videos";
      videos: VideosResult["videos"];
      error?: VideosResult["error"];
    }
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

// Each board reads `status` as its own enum; values for other boards are ignored.
const projectStatusSchema = z
  .enum(["featured", "regular"])
  .optional()
  .catch(undefined);
const postStatusSchema = z
  .enum(["draft", "published", "archived"])
  .optional()
  .catch(undefined);
const userStatusSchema = z
  .enum(["active", "suspended"])
  .optional()
  .catch(undefined);
const reportStatusSchema = z
  .enum(["pending", "reviewed", "dismissed"])
  .optional()
  .catch(undefined);

function toEngagementPoints(
  data: Awaited<ReturnType<typeof getAnalyticsTimeSeries>>["data"]
): EngagementPoint[] {
  if (!data) {
    return [];
  }
  return data.dates.map((date, i) => ({
    date,
    views: data.views[i] || 0,
    likes: data.likes[i] || 0,
    comments: data.comments[i] || 0,
  }));
}

async function loadOverview(days: number): Promise<DashboardBoardData> {
  const [statsResult, timeSeriesResult, projectsResult, postsResult] =
    await Promise.all([
      getPlatformStats(),
      getAnalyticsTimeSeries(days),
      getMostViewedProjects(10),
      getMostViewedPosts(10),
    ]);

  return {
    kind: "overview",
    days,
    stats: statsResult.stats ?? null,
    timeSeries: toEngagementPoints(timeSeriesResult.data),
    topProjects: projectsResult.projects ?? [],
    topPosts: postsResult.posts ?? [],
  };
}

async function loadAnalytics(days: number): Promise<DashboardBoardData> {
  const [period, growth, engagement, categories, roles, statuses, health] =
    await Promise.all([
      getPeriodSignupStats(days),
      getContentGrowthTimeSeries(days),
      getAnalyticsTimeSeries(days),
      getProjectsByCategory(8),
      getUsersByRole(),
      getPostsByStatus(),
      getCommunityHealthCounts(),
    ]);

  const failed = [
    period,
    growth,
    engagement,
    categories,
    roles,
    statuses,
    health,
  ].find((result) => !result.success);

  return {
    kind: "analytics",
    days,
    periodStats: {
      new_users: period.new_users || 0,
      new_projects: period.new_projects || 0,
      new_posts: period.new_posts || 0,
    },
    contentGrowth: growth.data ?? [],
    engagement: toEngagementPoints(engagement.data),
    categories: categories.categories ?? [],
    roles: roles.roles ?? [],
    postStatuses: statuses.statuses ?? [],
    health: health.counts ?? null,
    error: failed ? (failed.error ?? "Failed to load analytics") : undefined,
  };
}

/**
 * Fetch the data needed to render a single admin dashboard board, based on
 * the active tab and the current search params. Runs server-side from the
 * route loader.
 */
export async function loadDashboardBoardData(
  tab: DashboardTabValue,
  search: DashboardSearch
): Promise<DashboardBoardData> {
  const page = search.page ?? 1;
  const days = search.days ?? DEFAULT_DASHBOARD_DAYS;

  switch (tab) {
    case "overview":
      return await loadOverview(days);
    case "analytics":
      return await loadAnalytics(days);
    case "projects": {
      const [{ projects, totalCount, error }, { categories }] =
        await Promise.all([
          getAllProjects(
            {
              status: projectStatusSchema.parse(search.status),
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
            status: postStatusSchema.parse(search.status),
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
          role: search.role,
          status: userStatusSchema.parse(search.status),
        },
        page,
        20
      );
      return { kind: "users", users, totalCount, error, page };
    }
    case "comments": {
      const { reports, totalCount, error } = await getReportedComments(
        {
          status: reportStatusSchema.parse(search.status),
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
    case "videos": {
      const { videos, error } = await listVibeVideos();
      return { kind: "videos", videos, error };
    }
    default: {
      // Compile-time check: a new tab without a case fails tsc here.
      const unhandled: never = tab;
      return unhandled;
    }
  }
}
