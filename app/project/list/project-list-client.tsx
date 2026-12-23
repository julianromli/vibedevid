import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Plus } from "lucide-react";
import { motion, useInView } from "motion/react";
import type { ReactNode } from "react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Button } from "@/components/ui/button";
import { FilterControls } from "@/components/ui/filter-controls";
import { HeartButtonDisplay } from "@/components/ui/heart-button-display";
import { OptimizedAvatar } from "@/components/ui/optimized-avatar";
import { ProjectGridSkeleton } from "@/components/ui/skeleton";
import { UserDisplayName } from "@/components/ui/user-display-name";
import { ViewCountDisplay } from "@/components/ui/view-count-display";
import { useMediaQuery } from "@/hooks/use-media-query";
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

interface ProjectListCardProps {
  index: number;
  prefersReducedMotion: boolean;
  project: Project;
}

function ProjectListCard({
  project,
  index,
  prefersReducedMotion,
}: ProjectListCardProps) {
  const shouldEagerLoadThumbnail = index < EAGER_PROJECT_THUMBNAIL_COUNT;
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <motion.div
      animate={
        prefersReducedMotion || isInView
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: 30 }
      }
      className="group my-4 cursor-pointer py-0"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
      ref={ref}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.36,
        delay: prefersReducedMotion ? 0 : Math.min((index % 3) * 0.08, 0.24),
        ease: [0.2, 0, 0, 1],
      }}
      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
    >
      <Link
        className="block"
        params={{ slug: project.slug }}
        to="/project/$slug"
      >
        <div className="bg-background relative mb-4 overflow-hidden rounded-lg shadow-md transition-shadow duration-300 hover:shadow-lg motion-reduce:transition-none">
          <AspectRatio ratio={16 / 9}>
            <Image
              alt={project.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              decoding="async"
              layout="fullWidth"
              loading={shouldEagerLoadThumbnail ? "eager" : "lazy"}
              onError={(e) => {
                e.currentTarget.src = "/vibedev-guest-avatar.png";
              }}
              src={project.image || "/vibedev-guest-avatar.png"}
            />
          </AspectRatio>

          <div className="absolute top-3 left-3">
            <span className="rounded-full bg-black/70 px-2 py-1 text-xs text-white backdrop-blur-sm">
              {project.category}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-foreground group-hover:text-primary line-clamp-2 py-0 text-lg leading-tight font-semibold transition-colors duration-300">
            {project.title}
          </h3>
        </div>
      </Link>

      <div className="mt-3 flex items-center justify-between py-0">
        <div className="flex items-center gap-2.5">
          <Link
            className="relative z-10 flex cursor-pointer items-center gap-2.5 transition-opacity hover:opacity-80"
            params={{ username: project.author.username }}
            to="/$username"
          >
            <OptimizedAvatar
              alt={project.author.name}
              className="ring-muted ring-2"
              showSkeleton={false}
              size="sm"
              src={project.author.avatar}
            />
            <UserDisplayName
              className="text-muted-foreground text-sm font-medium"
              name={project.author.name}
              role={project.author.role}
            />
          </Link>
        </div>
        <div className="relative z-20 flex items-center gap-3">
          <ViewCountDisplay views={project.views || 0} />
          <HeartButtonDisplay likes={project.likes || 0} variant="default" />
        </div>
      </div>
    </motion.div>
  );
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
  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)"
  );

  const {
    selectedFilter,
    setSelectedFilter,
    selectedTrending,
    setSelectedTrending,
    filterOptions: resolvedFilterOptions,
    projects,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
  } = useProjectFilters({
    initialProjects,
    initialNextCursor,
    initialCategories: [
      { value: "all", label: tCommon("all") },
      ...filterOptions,
    ],
    initialFilter,
    initialSort,
    initialAuthor,
  });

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
      <ProjectListCard
        index={index}
        key={project.id}
        prefersReducedMotion={prefersReducedMotion}
        project={project}
      />
    ));
  }

  return (
    <>
      <div className="mb-8">
        <div className="space-y-4 md:hidden">
          <div className="flex justify-center">
            <Button
              asChild
              className="bg-primary hover:bg-primary/90 w-full max-w-sm"
            >
              <Link to="/project/submit">
                <Plus className="mr-2 h-4 w-4" />
                {t("submitButton")}
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FilterControls
              filterOptions={resolvedFilterOptions}
              selectedFilter={selectedFilter}
              setSelectedFilter={setSelectedFilter}
              triggerClassName="w-full justify-between"
            />

            <div className="relative">
              <select
                aria-label="Sort projects"
                className="border-border bg-background w-full rounded-lg border px-3 py-2 text-base pointer-fine:text-sm"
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
        </div>

        <div className="hidden md:grid md:grid-cols-[1fr_auto_1fr] md:items-center">
          <div className="justify-self-start">
            <FilterControls
              filterOptions={resolvedFilterOptions}
              selectedFilter={selectedFilter}
              setSelectedFilter={setSelectedFilter}
            />
          </div>

          <div className="justify-self-center">
            <Button asChild className="bg-primary hover:bg-primary/90">
              <Link to="/project/submit">
                <Plus className="mr-2 h-4 w-4" />
                {t("submitButton")}
              </Link>
            </Button>
          </div>

          <div className="relative justify-self-end">
            <select
              aria-label="Sort projects"
              className="border-border bg-background rounded-lg border px-3 py-2 text-base pointer-fine:text-sm"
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
