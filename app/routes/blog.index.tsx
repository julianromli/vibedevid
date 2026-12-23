import {
  createFileRoute,
  notFound,
  stripSearchParams,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import BlogPageClient from "@/app/blog/blog-page-client";
import { staticPageHead } from "@/lib/seo/page-meta";
import { fetchPublishedPosts } from "@/lib/server/blog-public";

const pageSchema = z.coerce.number().int().min(1);

const loadBlogIndexData = createServerFn({ method: "GET" })
  .validator(z.object({ page: pageSchema }))
  .handler(async ({ data: { page } }) => fetchPublishedPosts(page));

export const Route = createFileRoute("/blog/")({
  validateSearch: z.object({ page: pageSchema.default(1).catch(1) }),
  // Keep defaults out of the URL: /blog stays /blog (canonical, sitemap).
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search }) => ({ page: search.page }),
  staleTime: 60_000,
  gcTime: 5 * 60_000,
  loader: async ({ deps }) => {
    const data = await loadBlogIndexData({ data: { page: deps.page } });
    // A page past the end is not a real page.
    if (deps.page > 1 && data.posts.length === 0) {
      throw notFound();
    }
    return data;
  },
  head: ({ match }) => staticPageHead("blog", "/blog", match.context.locale),
  component: BlogIndexRoute,
});

function BlogIndexRoute() {
  const { posts, hasNextPage } = Route.useLoaderData();
  const { page } = Route.useSearch();

  return <BlogPageClient hasNextPage={hasNextPage} page={page} posts={posts} />;
}
