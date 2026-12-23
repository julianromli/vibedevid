/**
 * Project Showcase Section Component
 * Displays filtered and sorted project grid with load more functionality.
 *
 * Reads filter/sort state from `ProjectShowcaseProvider` via context rather
 * than receiving it as props.
 */

import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ProjectCard } from "@/components/project/project-card";
import { Button } from "@/components/ui/button";
import { FilterControls } from "@/components/ui/filter-controls";
import { ScrollReveal } from "@/components/ui/motion-wrapper";
import { ProjectGridSkeleton } from "@/components/ui/skeleton";
import type { SortBy } from "@/types/homepage";
import { useProjectShowcase } from "./project-showcase/project-showcase-context";

export function ProjectShowcase() {
  const { t } = useTranslation("projectShowcase");
  const { t: tCommon } = useTranslation("common");
  const {
    state: {
      projects,
      loading,
      loadingMore,
      hasMore,
      error,
      selectedFilter,
      selectedTrending,
      filterOptions,
    },
    actions: { setSelectedFilter, setSelectedTrending, loadMore },
  } = useProjectShowcase();

  const resolvedFilterOptions = [
    { value: "all", label: tCommon("all") },
    ...filterOptions,
  ];
  const trendingOptions: Array<{ value: SortBy; label: string }> = [
    { value: "trending", label: t("trendingOptions.trending") },
    { value: "top", label: t("trendingOptions.top") },
    { value: "newest", label: t("trendingOptions.newest") },
  ];

  return (
    <section className="bg-muted/20 scroll-mt-24 py-14 sm:py-16" id="projects">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="mb-10 text-center sm:mb-12">
          <h2 className="text-foreground mb-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            {t("title")}
          </h2>
          <p className="text-muted-foreground mx-auto max-w-2xl text-lg sm:text-xl">
            {t("description")}
          </p>
        </ScrollReveal>

        {/* Filter Controls: submit button on its own row on phones; filter,
            submit and sort in one row from md up. */}
        <div className="mb-8 grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
          <div className="md:justify-self-start">
            <FilterControls
              filterOptions={resolvedFilterOptions}
              selectedFilter={selectedFilter}
              setSelectedFilter={setSelectedFilter}
              triggerClassName="w-full justify-between md:w-auto"
            />
          </div>

          <div className="col-span-2 row-start-1 flex justify-center md:col-span-1 md:row-start-auto">
            <Button
              asChild
              className="bg-primary hover:bg-primary/90 w-full max-w-sm md:w-auto"
            >
              <Link to="/project/submit">
                <Plus className="mr-2 h-4 w-4" />
                {t("submitButton")}
              </Link>
            </Button>
          </div>

          <div className="md:justify-self-end">
            <FilterControls
              align="end"
              filterOptions={trendingOptions}
              selectedFilter={selectedTrending}
              setSelectedFilter={setSelectedTrending}
              triggerClassName="w-full justify-between md:w-auto"
            />
          </div>
        </div>

        {error ? (
          <p className="text-destructive mb-6 text-center" role="alert">
            {error}
          </p>
        ) : null}

        {!loading && projects.length === 0 && !error ? (
          <p className="text-muted-foreground py-12 text-center text-lg">
            {selectedFilter === "all"
              ? "No projects yet. Be the first to share one."
              : "No projects in this category."}
          </p>
        ) : null}

        {/* Project Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <ProjectGridSkeleton count={6} />
          ) : (
            projects.map((project, index) => (
              <ProjectCard index={index} key={project.id} project={project} />
            ))
          )}
        </div>

        {/* Load More button */}
        {!loading && hasMore && (
          <div className="mt-8 text-center">
            <Button
              className="px-8 py-2"
              disabled={loadingMore}
              onClick={loadMore}
              variant="outline"
            >
              {t("loadMoreButton")}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
