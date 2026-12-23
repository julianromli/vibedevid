import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ProjectCard } from "@/components/project/project-card";
import { Button } from "@/components/ui/button";
import { FilterControls } from "@/components/ui/filter-controls";
import { ProjectGridSkeleton } from "@/components/ui/skeleton";
import { useProjectFilters } from "@/hooks/use-project-filters";
import type { Project, ProjectFilterOption, SortBy } from "@/types/homepage";

const EAGER_PROJECT_THUMBNAIL_COUNT = 3;

interface ProjectListClientProps {
  filterOptions: ProjectFilterOption[];
  initialAuthor?: string;
  initialFilter: string;
  initialNextCursor?: string | null;
  initialProjects: Project[];
  initialSort: SortBy;
}

export function ProjectListClient({
  initialProjects,
  initialNextCursor = null,
  initialFilter,
  initialSort,
  initialAuthor,
  filterOptions,
}: ProjectListClientProps) {
  const { t } = useTranslation("projectList");
  const { t: tCommon } = useTranslation("common");

  const {
    selectedFilter,
    setSelectedFilter,
    selectedTrending,
    setSelectedTrending,
    projects,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
  } = useProjectFilters({
    initialProjects,
    initialNextCursor,
    initialFilter,
    initialSort,
    initialAuthor,
  });
  const resolvedFilterOptions = [
    { value: "all", label: tCommon("all") },
    ...filterOptions,
  ];

  const visibleProjectCount = projects.length;

  const trendingOptions = [
    { value: "trending" as SortBy, label: t("trendingOptions.trending") },
    { value: "top" as SortBy, label: t("trendingOptions.top") },
    { value: "newest" as SortBy, label: t("trendingOptions.newest") },
  ];

  let gridContent: ReactNode;
  if (loading) {
    gridContent = <ProjectGridSkeleton count={9} />;
  } else if (projects.length === 0) {
    gridContent = (
      <div className="col-span-full py-12 text-center">
        <p className="text-muted-foreground mb-4 text-xl">{t("noProjects")}</p>
        <Button asChild>
          <Link to="/project/submit">
            <Plus className="mr-2 h-4 w-4" />
            {t("beFirst")}
          </Link>
        </Button>
      </div>
    );
  } else {
    gridContent = projects.map((project, index) => (
      <ProjectCard
        eager={index < EAGER_PROJECT_THUMBNAIL_COUNT}
        index={index}
        key={project.id}
        project={project}
      />
    ));
  }

  return (
    <>
      {/* Submit button on its own row on phones; filter, submit and sort in
          one row from md up. */}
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
          <select
            aria-label="Sort projects"
            className="border-border bg-background w-full rounded-lg border px-3 py-2 text-base md:w-auto pointer-fine:text-sm"
            onChange={(e) => setSelectedTrending(e.target.value as SortBy)}
            value={selectedTrending}
          >
            {trendingOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <p className="text-destructive mb-6 text-center" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {gridContent}
      </div>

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

      {!loading && projects.length > 0 && (
        <div className="mt-8 text-center">
          <p className="text-muted-foreground">
            {t("showingProjects", { count: visibleProjectCount })}
          </p>
        </div>
      )}
    </>
  );
}
