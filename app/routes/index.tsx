import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { asc } from "drizzle-orm";
import { z } from "zod";
import HomePageClient from "@/app/home-page-client";
import { getCategories } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { vibeVideos } from "@/lib/db/schema";
import { parseSortParam } from "@/lib/routes/helpers";
import { staticPageHead } from "@/lib/seo/page-meta";
import { loadHomeProjects } from "@/lib/server/home-projects";
import {
  getCachedJson,
  SHORT_TTL_CACHE_KEYS,
  setCachedJson,
} from "@/lib/server/short-ttl-cache";
import { getApprovedTestimonials } from "@/lib/server/testimonials-public";
import { getVideoIconKey } from "@/lib/video-icon-key";
import type { ProjectFilterOption, SortBy, VibeVideo } from "@/types/homepage";

function resolveInitialFilter(
  categories: Awaited<ReturnType<typeof getCategories>>,
  requestedFilter: string | undefined
): string {
  const options = categories.map((category) => category.name);
  return requestedFilter && options.includes(requestedFilter)
    ? requestedFilter
    : "all";
}

async function getVibeVideos(): Promise<VibeVideo[]> {
  try {
    const cached = await getCachedJson<VibeVideo[]>(
      SHORT_TTL_CACHE_KEYS.vibeVideos
    );
    if (cached && cached.length > 0) {
      return cached;
    }

    const db = getDb();
    const data = await db
      .select()
      .from(vibeVideos)
      .orderBy(asc(vibeVideos.position));

    if (!data || data.length === 0) {
      // No videos yet: the home page hides the section instead of showing
      // placeholder content.
      return [];
    }

    const videos = data.map((video) => ({
      id: video.id,
      title: video.title,
      description: video.description,
      thumbnail: video.thumbnail,
      videoId: video.videoId,
      publishedAt: video.publishedAt,
      viewCount: video.viewCount ?? "0",
      position: video.position,
      iconKey: getVideoIconKey(video.title, video.description),
    }));
    await setCachedJson(SHORT_TTL_CACHE_KEYS.vibeVideos, videos);
    return videos;
  } catch (err) {
    console.error(
      "[getVibeVideos] failed:",
      err instanceof Error ? err.message : String(err)
    );
    return [];
  }
}

/**
 * Server-only data fetching for the home route. Wrapped in `createServerFn` so
 * server-only Drizzle queries never execute (or get bundled) on the client
 * when the loader re-runs during client-side navigation.
 */
const loadHomeData = createServerFn({ method: "GET" })
  .validator(
    z.object({
      filter: z.string().optional(),
      sort: z.enum(["trending", "top", "newest"]).optional(),
    })
  )
  .handler(async ({ data: search }) => {
    const categoriesPromise = getCategories();
    const initialSort: SortBy = search.sort ?? "newest";
    const requestedFilter = search.filter;

    const projectsPromise = categoriesPromise.then(
      async (resolvedCategories) => {
        const initialFilter = resolveInitialFilter(
          resolvedCategories,
          requestedFilter
        );
        const page = await loadHomeProjects(
          initialSort,
          initialFilter === "all" ? undefined : initialFilter
        );
        return {
          initialFilter,
          initialProjects: page.projects,
          initialNextCursor: page.nextCursor,
          initialError: page.error,
        };
      }
    );

    const [categories, initialVibeVideos, initialTestimonials, projectResult] =
      await Promise.all([
        categoriesPromise,
        getVibeVideos(),
        getApprovedTestimonials(),
        projectsPromise,
      ]);

    const categoryOptions: ProjectFilterOption[] = (categories ?? []).map(
      (category) => ({
        value: category.name,
        label: category.display_name,
      })
    );

    return {
      initialProjects: projectResult.initialProjects,
      initialNextCursor: projectResult.initialNextCursor,
      initialError: projectResult.initialError,
      initialCategories: categoryOptions,
      initialFilter: projectResult.initialFilter,
      initialSort,
      initialVibeVideos,
      initialTestimonials,
    };
  });

export const Route = createFileRoute("/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { filter?: string; sort?: SortBy } => ({
    filter: typeof search.filter === "string" ? search.filter : undefined,
    sort: parseSortParam(search.sort),
  }),
  loaderDeps: ({ search }) => ({ filter: search.filter, sort: search.sort }),
  loader: ({ deps }) =>
    loadHomeData({ data: { filter: deps.filter, sort: deps.sort } }),
  // Consolidate `?filter`/`?sort` variants onto the clean homepage URL so
  // crawlers don't treat each combination as a separate duplicate page.
  head: ({ match }) => staticPageHead("home", "/", match.context.locale),
  component: HomePageClient,
});
