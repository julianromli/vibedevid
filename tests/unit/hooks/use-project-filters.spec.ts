import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { Project, SortBy } from "@/types/homepage";

const navigate = vi.fn();
const fetchProjectsWithSortingFn = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
}));
vi.mock("@/lib/actions/projects.functions", () => ({
  fetchProjectsWithSortingFn: (...args: unknown[]) =>
    fetchProjectsWithSortingFn(...args),
}));
vi.mock("@/lib/categories.functions", () => ({
  getCategoriesFn: vi.fn().mockResolvedValue([]),
}));

const { useProjectFilters } = await import("@/hooks/use-project-filters");

function project(id: number): Project {
  return {
    id,
    slug: `p-${id}`,
    title: `Project ${id}`,
    category: "web",
    createdAt: "2026-01-01",
    image: null,
    likes: 0,
    views: 0,
    author: { name: "A", username: "a", avatar: "" },
  };
}

interface LoaderProps {
  initialFilter: string;
  initialNextCursor: string | null;
  initialProjects: Project[];
  initialSort: SortBy;
}

const categories = [{ value: "web", label: "Web" }];

function renderFilters(initialProps: LoaderProps) {
  return renderHook(
    (props: LoaderProps) =>
      useProjectFilters({ ...props, initialCategories: categories }),
    { initialProps }
  );
}

describe("useProjectFilters", () => {
  beforeEach(() => {
    navigate.mockReset();
    fetchProjectsWithSortingFn.mockReset();
  });

  it("changing the filter only updates the URL and never fetches the first page", () => {
    const { result } = renderFilters({
      initialProjects: [project(1)],
      initialNextCursor: null,
      initialFilter: "all",
      initialSort: "newest",
    });

    act(() => result.current.setSelectedFilter("web"));

    expect(fetchProjectsWithSortingFn).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledTimes(1);
    const { search } = navigate.mock.calls[0][0];
    expect(search({ author: "x" })).toEqual({
      author: "x",
      filter: "web",
      sort: undefined,
    });
    // Optimistic selection while the loader runs.
    expect(result.current.selectedFilter).toBe("web");
    expect(result.current.loading).toBe(true);
  });

  it("derives the list from new loader data and drops loaded-more pages", async () => {
    fetchProjectsWithSortingFn.mockResolvedValue({
      projects: [project(2)],
      nextCursor: null,
      error: null,
    });
    const { result, rerender } = renderFilters({
      initialProjects: [project(1)],
      initialNextCursor: "cursor-1",
      initialFilter: "all",
      initialSort: "newest",
    });

    act(() => result.current.loadMore());
    await waitFor(() =>
      expect(result.current.projects.map((p) => p.id)).toEqual([1, 2])
    );
    expect(fetchProjectsWithSortingFn.mock.calls[0][0].data).toMatchObject({
      cursor: "cursor-1",
      sortBy: "newest",
      category: undefined,
    });
    expect(result.current.hasMore).toBe(false);

    act(() => result.current.setSelectedFilter("web"));
    rerender({
      initialProjects: [project(3)],
      initialNextCursor: "cursor-3",
      initialFilter: "web",
      initialSort: "newest",
    });

    expect(result.current.projects.map((p) => p.id)).toEqual([3]);
    expect(result.current.selectedFilter).toBe("web");
    expect(result.current.loading).toBe(false);
    expect(result.current.hasMore).toBe(true);
  });

  it("ignores a load-more response that arrives after the filter changed", async () => {
    let resolveFetch: (value: unknown) => void = () => undefined;
    fetchProjectsWithSortingFn.mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve;
      })
    );
    const { result, rerender } = renderFilters({
      initialProjects: [project(1)],
      initialNextCursor: "cursor-1",
      initialFilter: "all",
      initialSort: "newest",
    });

    act(() => result.current.loadMore());
    rerender({
      initialProjects: [project(5)],
      initialNextCursor: null,
      initialFilter: "web",
      initialSort: "newest",
    });
    await act(async () => {
      resolveFetch({ projects: [project(2)], nextCursor: null, error: null });
      await Promise.resolve();
    });

    expect(result.current.projects.map((p) => p.id)).toEqual([5]);
    expect(result.current.loadingMore).toBe(false);
  });
});
