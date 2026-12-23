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

const BOARD_TAB: DashboardTabValue = "blog";
const STATUS_FILTERS = ["published", "draft", "archived"] as const;

export function PostFilters() {
  const navigate = useNavigate();
  const { search, status } = useSearch({ from: "/_admin/dashboard" });

  const applyFilters = (filters: { search?: string; status?: typeof status }) =>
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

  const hasFilters = search || status;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <FilterSearch
        label="Search posts"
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
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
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
