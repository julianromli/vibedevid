/**
 * Project Showcase Context
 *
 * Owns all project filtering/sorting state via `useProjectFilters` and exposes
 * it through a generic `{ state, actions, meta }` interface. This is the only
 * place that knows *how* the state is managed, so the page no longer drills
 * filter props into `ProjectShowcase`, and subcomponents read what they need
 * from context instead of props.
 */

"use client";

import { createContext, use, useMemo } from "react";
import { useProjectFilters } from "@/hooks/use-project-filters";
import type { Project, ProjectFilterOption, SortBy } from "@/types/homepage";

interface ProjectShowcaseState {
  error: string | null;
  filterOptions: ProjectFilterOption[];
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  projects: Project[];
  selectedFilter: string;
  selectedTrending: SortBy;
}

interface ProjectShowcaseActions {
  loadMore: () => void;
  setSelectedFilter: (filter: string) => void;
  setSelectedTrending: (trending: SortBy) => void;
}

interface ProjectShowcaseContextValue {
  actions: ProjectShowcaseActions;
  state: ProjectShowcaseState;
}

const ProjectShowcaseContext =
  createContext<ProjectShowcaseContextValue | null>(null);

interface ProjectShowcaseProviderProps {
  children: React.ReactNode;
  initialCategories: ProjectFilterOption[];
  initialError?: string | null;
  initialFilter: string;
  initialNextCursor?: string | null;
  initialProjects: Project[];
  initialSort: SortBy;
}

export function ProjectShowcaseProvider({
  children,
  initialProjects,
  initialNextCursor = null,
  initialError = null,
  initialCategories,
  initialFilter,
  initialSort,
}: ProjectShowcaseProviderProps) {
  const projectFilters = useProjectFilters({
    authReady: true,
    initialProjects,
    initialNextCursor,
    initialError,
    initialCategories,
    initialFilter,
    initialSort,
  });

  const value = useMemo<ProjectShowcaseContextValue>(
    () => ({
      state: {
        projects: projectFilters.projects,
        loading: projectFilters.loading,
        loadingMore: projectFilters.loadingMore,
        hasMore: projectFilters.hasMore,
        error: projectFilters.error,
        selectedFilter: projectFilters.selectedFilter,
        selectedTrending: projectFilters.selectedTrending,
        filterOptions: projectFilters.filterOptions,
      },
      actions: {
        setSelectedFilter: projectFilters.setSelectedFilter,
        setSelectedTrending: projectFilters.setSelectedTrending,
        loadMore: projectFilters.loadMore,
      },
    }),
    [
      projectFilters.projects,
      projectFilters.loading,
      projectFilters.loadingMore,
      projectFilters.hasMore,
      projectFilters.error,
      projectFilters.loadMore,
      projectFilters.selectedFilter,
      projectFilters.selectedTrending,
      projectFilters.filterOptions,
      projectFilters.setSelectedFilter,
      projectFilters.setSelectedTrending,
    ]
  );

  return (
    <ProjectShowcaseContext value={value}>{children}</ProjectShowcaseContext>
  );
}

export function useProjectShowcase(): ProjectShowcaseContextValue {
  const context = use(ProjectShowcaseContext);
  if (!context) {
    throw new Error(
      "useProjectShowcase must be used within a ProjectShowcaseProvider"
    );
  }
  return context;
}
