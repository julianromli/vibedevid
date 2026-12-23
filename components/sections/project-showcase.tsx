/**
 * Project Showcase Section Component
 * Displays filtered and sorted project grid with load more functionality.
 *
 * Reads filter/sort state from `ProjectShowcaseProvider` via context rather
 * than receiving it as props. Dropdowns own their own open/close state.
 */

import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { ChevronDown, Plus } from "lucide-react";
import { motion, useInView } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Button } from "@/components/ui/button";
import { FilterControls } from "@/components/ui/filter-controls";
import { HeartButtonDisplay } from "@/components/ui/heart-button-display";
import { ScrollReveal } from "@/components/ui/motion-wrapper";
import { OptimizedAvatar } from "@/components/ui/optimized-avatar";
import { UserDisplayName } from "@/components/ui/user-display-name";
import { ViewCountDisplay } from "@/components/ui/view-count-display";
import { useClickOutside } from "@/hooks/use-click-outside";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { Project, SortBy } from "@/types/homepage";
import { useProjectShowcase } from "./project-showcase/project-showcase-context";

const MotionDiv = motion.div;

const skeletonKeys = [
  "skeleton-1",
  "skeleton-2",
  "skeleton-3",
  "skeleton-4",
  "skeleton-5",
  "skeleton-6",
];

type TrendingDropdownPlacement = "mobile" | "desktop";

interface TrendingDropdownProps {
  onChange: (value: SortBy) => void;
  options: Array<{ value: SortBy; label: string }>;
  placement: TrendingDropdownPlacement;
  selectedTrending: SortBy;
}

const TRENDING_PLACEMENT_CLASSES: Record<
  TrendingDropdownPlacement,
  { container: string; button: string; menu: string }
> = {
  mobile: {
    container: "relative",
    button: "w-full justify-between",
    menu: "bg-background border-border absolute top-full right-0 z-10 mt-2 w-40 rounded-lg border shadow-lg",
  },
  desktop: {
    container: "relative justify-self-end",
    button: "flex items-center gap-2",
    menu: "bg-background border-border absolute top-full right-0 z-10 mt-2 w-32 rounded-lg border shadow-lg",
  },
};

function TrendingDropdown({
  selectedTrending,
  options,
  onChange,
  placement,
}: TrendingDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setIsOpen(false), []);
  useClickOutside(containerRef, close, isOpen);

  const classes = TRENDING_PLACEMENT_CLASSES[placement];
  const selectedOption = options.find(
    (option) => option.value === selectedTrending
  );

  return (
    <div className={classes.container} ref={containerRef}>
      <Button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={classes.button}
        onClick={() => setIsOpen(!isOpen)}
        variant="outline"
      >
        {selectedOption?.label ?? options[0]?.label}
        <ChevronDown
          className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </Button>

      {isOpen ? (
        <div className={classes.menu}>
          <div className="p-2">
            {options.map((option) => (
              <button
                className={`hover:bg-muted w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  selectedTrending === option.value
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground"
                }`}
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface ProjectCardProps {
  index: number;
  prefersReducedMotion: boolean;
  project: Project;
}

function ProjectCard({
  project,
  index,
  prefersReducedMotion,
}: ProjectCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <MotionDiv
      animate={
        prefersReducedMotion || isInView
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: 30 }
      }
      className="[contain-intrinsic-size:0_500px] [content-visibility:auto]"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
      ref={ref}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.36,
        delay: prefersReducedMotion ? 0 : Math.min((index % 3) * 0.08, 0.24),
        ease: [0.2, 0, 0, 1],
      }}
      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
    >
      <div className="group my-4 cursor-pointer py-0">
        <Link
          className="block transition-[scale] duration-150 ease-out active:scale-[0.99] active:delay-100 motion-reduce:active:scale-100"
          params={{ slug: project.slug }}
          to="/project/$slug"
        >
          {/* Thumbnail Preview Section */}
          <div className="bg-background border-border/60 relative mb-4 overflow-hidden rounded-lg border shadow-sm transition-all duration-300 hover:shadow-md motion-reduce:transition-none">
            <AspectRatio ratio={16 / 9}>
              <Image
                alt={project.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                decoding="async"
                layout="fullWidth"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.src = "/vibedev-guest-avatar.png";
                }}
                src={project.image || "/vibedev-guest-avatar.png"}
              />
            </AspectRatio>

            {/* Category Badge */}
            <div className="absolute top-3 left-3">
              <span className="text-foreground border-border/70 bg-background/85 rounded-full border px-2 py-1 text-xs backdrop-blur-sm">
                {project.category}
              </span>
            </div>
          </div>

          {/* Project Details Section */}
          <div className="space-y-3">
            <h3 className="text-foreground group-hover:text-primary line-clamp-2 py-0 text-lg leading-tight font-semibold transition-colors duration-300">
              {project.title}
            </h3>
          </div>
        </Link>

        {/* Author and Stats */}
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
      </div>
    </MotionDiv>
  );
}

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
  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)"
  );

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

        {/* Filter Controls */}
        <div className="mb-8">
          {/* Mobile Layout: stacked + balanced widths */}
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

              <TrendingDropdown
                onChange={setSelectedTrending}
                options={trendingOptions}
                placement="mobile"
                selectedTrending={selectedTrending}
              />
            </div>
          </div>

          {/* Tablet/Desktop Layout: all controls aligned in one row */}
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

            <TrendingDropdown
              onChange={setSelectedTrending}
              options={trendingOptions}
              placement="desktop"
              selectedTrending={selectedTrending}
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
          {loading
            ? skeletonKeys.map((skeletonKey) => (
                <div
                  className="group my-4 cursor-pointer py-0"
                  key={skeletonKey}
                >
                  <div className="bg-muted relative mb-4 animate-pulse overflow-hidden rounded-lg">
                    <div className="bg-muted h-64 w-full" />
                  </div>
                  <div className="space-y-3">
                    <div className="bg-muted h-6 animate-pulse rounded" />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="bg-muted h-8 w-8 animate-pulse rounded-full" />
                        <div className="bg-muted h-4 w-24 animate-pulse rounded" />
                      </div>
                      <div className="bg-muted h-8 w-16 animate-pulse rounded" />
                    </div>
                  </div>
                </div>
              ))
            : projects.map((project, index) => (
                <ProjectCard
                  index={index}
                  key={project.id}
                  prefersReducedMotion={prefersReducedMotion}
                  project={project}
                />
              ))}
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
