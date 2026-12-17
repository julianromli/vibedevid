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
import {
  getServerT,
  getSingleSearchParam,
  normalizeSortParam,
} from "@/lib/routes/helpers";
import { publicPageHead } from "@/lib/seo/page-meta";
import { fetchProjectPage } from "@/lib/server/project-public";

/**
 * Server-only data fetching for the project list. Wrapped in `createServerFn`
 * so the server-only Supabase clients / translations never execute (or get
 * bundled) on the client when the loader re-runs during client-side navigation.
 */
const loadProjectListData = createServerFn({ method: "GET" })
  .validator(
    z.object({
      filter: z.string().optional(),
      sort: z.string().optional(),
      author: z.string().optional(),
    })
  )
  .handler(async ({ data: search }) => {
    const [t, categories] = await Promise.all([
      getServerT("projectList"),
      getCategories(),
    ]);

    const initialSort = normalizeSortParam(getSingleSearchParam(search.sort));
    const initialAuthor = getSingleSearchParam(search.author);
    const requestedFilter = getSingleSearchParam(search.filter);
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
      title: t("title"),
      description: t("description"),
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
  ): { filter?: string; sort?: string; author?: string } => ({
    filter: typeof search.filter === "string" ? search.filter : undefined,
    sort: typeof search.sort === "string" ? search.sort : undefined,
    author: typeof search.author === "string" ? search.author : undefined,
  }),
  loaderDeps: ({ search }) => ({
    filter: search.filter,
    sort: search.sort,
    author: search.author,
  }),
  loader: async ({ deps, context }) => {
    const data = await loadProjectListData({
      data: { filter: deps.filter, sort: deps.sort, author: deps.author },
    });
    // Reuse the user already resolved in the root `beforeLoad` instead of
    // re-querying it here (saves a `users` SELECT per project-list request).
    const currentUser = context.currentUser;
    const user = currentUser
      ? {
          name: currentUser.name,
          email: currentUser.email,
          avatar: currentUser.avatar,
          username: currentUser.username,
          role: currentUser.role,
        }
      : null;
    return {
      ...data,
      isLoggedIn: !!currentUser,
      user,
    };
  },
  // Self-referencing canonical to the clean list URL so `?filter`/`?sort`
  // variants consolidate onto a single indexable page.
  head: () =>
    publicPageHead({
      title: "Project Showcase Vibe Coding Indonesia | VibeDev ID",
      description:
        "Jelajahi dan filter project dari komunitas vibe coding Indonesia. Lihat karya developer Indonesia yang dibangun dengan AI coding tools.",
      path: "/project/list",
    }),
  component: ProjectListRoute,
});

function ProjectListRoute() {
  const data = Route.useLoaderData();
  const { t } = useTranslation("common");

  return (
    <div className="bg-background min-h-screen">
      <div className="bg-grid-pattern relative min-h-screen">
        <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />

        <Navbar
          isLoggedIn={data.isLoggedIn}
          showNavigation={true}
          user={data.user ?? undefined}
        />

        <section className="relative bg-transparent py-12 pt-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <PageBreadcrumbs
              items={[
                { name: t("breadcrumbs.home"), href: "/" },
                { name: t("breadcrumbs.projects"), href: "/project/list" },
              ]}
            />
            <ScrollReveal className="mb-12 text-center">
              <h1 className="text-foreground mb-4 text-4xl font-bold tracking-tight lg:text-5xl">
                {data.title}
              </h1>
              <p className="text-muted-foreground mx-auto max-w-2xl text-xl">
                {data.description}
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
        </section>

        <Footer />
      </div>
    </div>
  );
}
