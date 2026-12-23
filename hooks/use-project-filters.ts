/**
 * Project filtering and sorting hook.
 *
 * The route loader is the single source of truth for the first page of
 * projects: changing the filter or sort only writes `?filter`/`?sort` to the
 * URL, which re-runs the loader (its `loaderDeps` include both) and hands this
 * hook fresh props. The hook never fetches the first page itself.
 *
 * The only client fetch is "load more" (cursor pagination), whose extra pages
 * are tagged with the loader page they extend, so a new loader result (filter
 * change, back/forward) drops them and the visible list resets.
 */

import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { fetchProjectsWithSortingFn } from "@/lib/actions/projects.functions";
import { PROJECT_PAGE_SIZE } from "@/lib/project-page-cursor";
import type { Project, SortBy } from "@/types/homepage";

/**
 * The `initial*` values are the route loader's current data, not a one-time
 * seed: the hook re-derives its list from them on every render.
 */
interface UseProjectFiltersOptions {
  initialAuthor?: string;
  initialError?: string | null;
  initialFilter?: string;
  initialNextCursor?: string | null;
  initialProjects?: Project[];
  initialSort?: SortBy;
}

const ALL_FILTER_VALUE = "all";
const DEFAULT_SORT: SortBy = "newest";
const PROJECT_FETCH_TIMEOUT_MS = 10_000;
const EMPTY_PROJECTS: Project[] = [];

/** Client state that only applies to the loader page it was created for. */
interface PageScoped {
  base: Project[];
}

interface ExtraPages extends PageScoped {
  nextCursor: string | null;
  projects: Project[];
}

interface PendingSelection extends PageScoped {
  filter: string;
  sort: SortBy;
}

interface LoadMoreStatus extends PageScoped {
  error: string | null;
  loading: boolean;
}

function forBase<T extends PageScoped>(
  value: T | null,
  base: Project[]
): T | null {
  return value && value.base === base ? value : null;
}

export function useProjectFilters({
  initialProjects = EMPTY_PROJECTS,
  initialFilter = ALL_FILTER_VALUE,
  initialSort = DEFAULT_SORT,
  initialNextCursor = null,
  initialError = null,
  initialAuthor,
}: UseProjectFiltersOptions) {
  const navigate = useNavigate();
  const base = initialProjects;

  const [pendingState, setPending] = useState<PendingSelection | null>(null);
  const [extraState, setExtra] = useState<ExtraPages | null>(null);
  const [loadMoreState, setLoadMoreStatus] = useState<LoadMoreStatus | null>(
    null
  );

  const pending = forBase(pendingState, base);
  const extra = forBase(extraState, base);
  const loadMoreStatus = forBase(loadMoreState, base);

  // Show the user's choice right away; the list catches up when the loader
  // returns a new page (which also clears `pending`).
  const selectedFilter = pending?.filter ?? initialFilter;
  const selectedTrending = pending?.sort ?? initialSort;
  const loading =
    pending !== null &&
    (pending.filter !== initialFilter || pending.sort !== initialSort);

  const projects = extra ? [...base, ...extra.projects] : base;
  const nextCursor = extra ? extra.nextCursor : initialNextCursor;
  const loadingMore = loadMoreStatus?.loading ?? false;
  const error = loadMoreStatus?.error ?? initialError;

  const loadMore = () => {
    if (!nextCursor || loading || loadingMore) {
      return;
    }

    const cursor = nextCursor;
    setLoadMoreStatus({ base, loading: true, error: null });

    void fetchProjectsWithSortingFn({
      data: {
        sortBy: initialSort,
        category:
          initialFilter === ALL_FILTER_VALUE ? undefined : initialFilter,
        limit: PROJECT_PAGE_SIZE,
        cursor,
        authorUsername: initialAuthor,
      },
      signal: AbortSignal.timeout(PROJECT_FETCH_TIMEOUT_MS),
    })
      .then((result) => {
        if (result.error) {
          throw new Error(result.error);
        }
        // Results for a page the loader has since replaced are dropped by
        // `forBase`, so a late response can't leak into a new filter.
        setExtra((current) => ({
          base,
          projects: [
            ...(forBase(current, base)?.projects ?? []),
            ...(result.projects ?? []),
          ],
          nextCursor: result.nextCursor,
        }));
        setLoadMoreStatus({ base, loading: false, error: null });
      })
      .catch((loadMoreError: unknown) => {
        console.error("Error fetching more projects:", loadMoreError);
        setLoadMoreStatus({
          base,
          loading: false,
          error: "Could not load more projects",
        });
      });
  };

  const writeSearch = (filter: string, sort: SortBy) => {
    setPending({ base, filter, sort });
    void navigate({
      to: ".",
      search: (prev) => ({
        ...(prev as { filter?: string; sort?: string; author?: string }),
        filter: filter === ALL_FILTER_VALUE ? undefined : filter,
        sort: sort === DEFAULT_SORT ? undefined : sort,
      }),
      replace: true,
      resetScroll: false,
    });
  };

  const setSelectedFilter = (filter: string) => {
    writeSearch(filter, selectedTrending);
  };

  const setSelectedTrending = (sort: SortBy) => {
    writeSearch(selectedFilter, sort);
  };

  return {
    selectedFilter,
    setSelectedFilter,
    selectedTrending,
    setSelectedTrending,
    error,
    projects,
    loading,
    loadingMore,
    hasMore: Boolean(nextCursor),
    loadMore,
  };
}
