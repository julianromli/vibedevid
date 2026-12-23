import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { FilterSearch } from "@/app/(admin)/dashboard/components/filter-search";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DashboardTabValue } from "@/lib/admin/dashboard-tabs";

const BOARD_TAB: DashboardTabValue = "projects";
const STATUS_FILTERS = ["featured", "regular"] as const;

interface ProjectFiltersProps {
  categories: string[];
}

export function ProjectFilters({ categories }: ProjectFiltersProps) {
  const navigate = useNavigate();
  const { search, status, category } = useSearch({ from: "/_admin/dashboard" });

  const applyFilters = (filters: {
    search?: string;
    status?: typeof status;
    category?: string;
  }) =>
    navigate({
      to: "/dashboard",
      // Reset to first page on filter change
      search: (prev) => ({
        ...prev,
        ...filters,
        tab: BOARD_TAB,
        page: undefined,
      }),
    });

  const hasFilters = search || status || category;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <FilterSearch
        label="Search projects"
        onSearch={(value) => applyFilters({ search: value })}
        value={search}
      />

      <div className="flex items-center gap-2">
        <Select
          onValueChange={(value) =>
            applyFilters({ status: STATUS_FILTERS.find((s) => s === value) })
          }
          value={status ?? "all"}
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="featured">Featured</SelectItem>
            <SelectItem value="regular">Regular</SelectItem>
          </SelectContent>
        </Select>

        <Select
          onValueChange={(value) =>
            applyFilters({ category: value === "all" ? undefined : value })
          }
          value={category ?? "all"}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters ? (
          <Button asChild size="sm" variant="ghost">
            <Link search={{ tab: BOARD_TAB }} to="/dashboard">
              Clear
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
