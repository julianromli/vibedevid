"use client";

import { IconFilter, IconSearch } from "@tabler/icons-react";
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
import { useNavigate, useSearchParams } from "@/lib/navigation";

const BOARD_TAB: DashboardTabValue = "projects";

interface ProjectFiltersProps {
  categories: string[];
}

export function ProjectFilters({ categories }: ProjectFiltersProps) {
  const navigate = useNavigate();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "all");
  const [category, setCategory] = useState(
    searchParams.get("category") || "all"
  );

  const applyFilters = () => {
    navigate({
      to: "/dashboard",
      search: {
        tab: BOARD_TAB,
        search: search || undefined,
        status: status === "all" ? undefined : status,
        category: category === "all" ? undefined : category,
        // Reset to first page on filter change
        page: undefined,
      },
    });
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setCategory("all");
    navigate({ to: "/dashboard", search: { tab: BOARD_TAB } });
  };

  const hasFilters = search || status !== "all" || category !== "all";

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative max-w-sm flex-1">
        <IconSearch className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          className="pl-10"
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && applyFilters()}
          placeholder="Search projects..."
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
            <SelectItem value="featured">Featured</SelectItem>
            <SelectItem value="regular">Regular</SelectItem>
          </SelectContent>
        </Select>

        <Select onValueChange={setCategory} value={category}>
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
