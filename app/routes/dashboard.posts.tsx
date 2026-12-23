import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  POST_STATUS_FILTERS,
  PostDashboardClient,
} from "@/app/dashboard/posts/post-dashboard-client";
import { getAuthorPosts } from "@/lib/actions/blog";
import { NOINDEX_META } from "@/lib/seo/site-url";

const dashboardPostsQuery = z.object({
  status: z.enum(POST_STATUS_FILTERS),
  page: z.coerce.number().int().min(1),
});

const loadDashboardPosts = createServerFn({ method: "GET" })
  .validator(dashboardPostsQuery)
  .handler(async ({ data: { status, page } }) => {
    // getAuthorPosts reads the session and only returns the caller's posts.
    const result = await getAuthorPosts(page, status);
    return {
      posts: result.data,
      totalPages: Math.max(1, Math.ceil(result.total / result.pageSize)),
    };
  });

export const Route = createFileRoute("/dashboard/posts")({
  validateSearch: z.object({
    status: dashboardPostsQuery.shape.status.default("all").catch("all"),
    page: dashboardPostsQuery.shape.page.default(1).catch(1),
  }),
  // Keep defaults out of the URL: /dashboard/posts stays /dashboard/posts.
  search: {
    middlewares: [stripSearchParams({ status: "all", page: 1 })],
  },
  // UI gate from the user the root route already resolved.
  beforeLoad: ({ context, location }) => {
    if (!context.currentUser) {
      throw redirect({
        to: "/user/auth",
        search: { redirectTo: location.href },
      });
    }
  },
  loaderDeps: ({ search }) => ({ status: search.status, page: search.page }),
  loader: async ({ deps }) => loadDashboardPosts({ data: deps }),
  head: () => ({
    meta: [
      { title: "Blog Dashboard | VibeDev ID" },
      { name: "description", content: "Manage your community blog posts" },
      NOINDEX_META,
    ],
  }),
  component: DashboardPostsRoute,
});

function DashboardPostsRoute() {
  const { posts, totalPages } = Route.useLoaderData();
  const { status, page } = Route.useSearch();

  return (
    <PostDashboardClient
      page={page}
      posts={posts}
      status={status}
      totalPages={totalPages}
    />
  );
}
