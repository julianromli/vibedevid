import { IconFilter, IconSearch } from "@tabler/icons-react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DashboardTabValue } from "@/lib/admin/dashboard-tabs";

const BOARD_TAB: DashboardTabValue = "blog";

export function PostFilters() {
  const navigate = useNavigate();
  const currentSearch = useSearch({ strict: false });

  const [search, setSearch] = useState(currentSearch.search || "");
  const [status, setStatus] = useState(currentSearch.status || "all");

  const applyFilters = () => {
    navigate({
      to: "/dashboard",
      search: {
        tab: BOARD_TAB,
        search: search || undefined,
        status: status === "all" ? undefined : status,
        // Reset to first page on filter change
        page: undefined,
      },
    });
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    navigate({ to: "/dashboard", search: { tab: BOARD_TAB } });
  };

  const hasFilters = search || status !== "all";

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative max-w-sm flex-1">
        <IconSearch className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          className="pl-10"
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && applyFilters()}
          placeholder="Search posts..."
          value={search}
        />
      </div>

      <div className="flex items-center gap-2">
        <Select onValueChange={setStatus} value={status}>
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

        <Button onClick={applyFilters} size="sm" variant="secondary">
          <IconFilter className="mr-1 h-4 w-4" />
          Filter
        </Button>

        {hasFilters ? (
          <Button onClick={clearFilters} size="sm" variant="ghost">
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}
