import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { ProjectListClient } from "@/app/project/list/project-list-client";
import { PageBreadcrumbs } from "@/components/seo/page-breadcrumbs";
import { Footer } from "@/components/ui/footer";
import { ScrollReveal } from "@/components/ui/motion-wrapper";
import { Navbar } from "@/components/ui/navbar";
import { getCategories } from "@/lib/categories";
import { PROJECT_PAGE_SIZE } from "@/lib/project-page-cursor";
import { parseSortParam } from "@/lib/routes/helpers";
import { staticPageHead } from "@/lib/seo/page-meta";
import { fetchProjectPage } from "@/lib/server/project-public";
import type { SortBy } from "@/types/homepage";

/**
 * Server-only data fetching for the project list. Wrapped in `createServerFn`
 * so server-only Drizzle queries never execute (or get bundled) on the client
 * when the loader re-runs during client-side navigation.
 */
const loadProjectListData = createServerFn({ method: "GET" })
  .validator(
    z.object({
      filter: z.string().optional(),
      sort: z.enum(["trending", "top", "newest"]).optional(),
      author: z.string().optional(),
    })
  )
  .handler(async ({ data: search }) => {
    const categories = await getCategories();

    const initialSort: SortBy = search.sort ?? "newest";
    const initialAuthor = search.author;
    const requestedFilter = search.filter;
    const initialFilter =
      requestedFilter &&
      categories.some((category) => category.name === requestedFilter)
        ? requestedFilter
        : "all";

    const page = await fetchProjectPage({
      sortBy: initialSort,
      category: initialFilter === "all" ? undefined : initialFilter,
      authorUsername: initialAuthor,
      limit: PROJECT_PAGE_SIZE,
    });

    const filterOptions = categories.map((cat) => ({
      value: cat.name,
      label: cat.display_name,
    }));
    const normalizedProjects = page.projects.map((project) => ({
      ...project,
      image: project.image ?? "/vibedev-guest-avatar.png",
    }));

    return {
      initialProjects: normalizedProjects,
      initialNextCursor: page.nextCursor,
      initialFilter,
      initialSort,
      initialAuthor,
      filterOptions,
    };
  });

export const Route = createFileRoute("/project/list")({
  validateSearch: (
    search: Record<string, unknown>
  ): { filter?: string; sort?: SortBy; author?: string } => ({
    filter: typeof search.filter === "string" ? search.filter : undefined,
    sort: parseSortParam(search.sort),
    author: typeof search.author === "string" ? search.author : undefined,
  }),
  loaderDeps: ({ search }) => ({
    filter: search.filter,
    sort: search.sort,
    author: search.author,
  }),
  loader: ({ deps }) =>
    loadProjectListData({
      data: { filter: deps.filter, sort: deps.sort, author: deps.author },
    }),
  // Self-referencing canonical to the clean list URL so `?filter`/`?sort`
  // variants consolidate onto a single indexable page.
  head: ({ match }) =>
    staticPageHead("projects", "/project/list", match.context.locale),
  component: ProjectListRoute,
});

function ProjectListRoute() {
  const data = Route.useLoaderData();
  const { t } = useTranslation("common");
  const { t: tList } = useTranslation("projectList");

  return (
    <div className="bg-background min-h-svh">
      <div className="bg-grid-pattern relative min-h-svh">
        <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />

        <Navbar showNavigation={true} />

        <main
          className="relative bg-transparent py-12 pt-24 outline-none"
          id="main-content"
          tabIndex={-1}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <PageBreadcrumbs
              items={[
                { name: t("breadcrumbs.home"), href: "/" },
                { name: t("breadcrumbs.projects"), href: "/project/list" },
              ]}
            />
            <ScrollReveal className="mb-12 text-center">
              <h1 className="text-foreground mb-4 text-4xl font-bold tracking-tight lg:text-5xl">
                {tList("title")}
              </h1>
              <p className="text-muted-foreground mx-auto max-w-2xl text-xl">
                {tList("description")}
              </p>
            </ScrollReveal>

            <ProjectListClient
              filterOptions={data.filterOptions}
              initialAuthor={data.initialAuthor}
              initialFilter={data.initialFilter}
              initialNextCursor={data.initialNextCursor}
              initialProjects={data.initialProjects}
              initialSort={data.initialSort}
            />
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
