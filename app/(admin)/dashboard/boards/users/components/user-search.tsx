"use client";

import { IconFilter, IconSearch } from "@tabler/icons-react";
import { useEffect, useState } from "react";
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

const BOARD_TAB: DashboardTabValue = "users";

export function UserSearch() {
  const navigate = useNavigate();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [role, setRole] = useState(searchParams.get("role") || "all");
  const [status, setStatus] = useState(searchParams.get("status") || "all");

  // Sync state with URL params when they change
  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    setRole(searchParams.get("role") || "all");
    setStatus(searchParams.get("status") || "all");
  }, [searchParams]);

  const applyFilters = () => {
    navigate({
      to: "/dashboard",
      search: {
        tab: BOARD_TAB,
        search: search || undefined,
        role: role === "all" ? undefined : role,
        status: status === "all" ? undefined : status,
        page: undefined,
      },
    });
  };

  const clearFilters = () => {
    setSearch("");
    setRole("all");
    setStatus("all");
    navigate({ to: "/dashboard", search: { tab: BOARD_TAB } });
  };

  const hasFilters = search || role !== "all" || status !== "all";

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative max-w-sm flex-1">
        <IconSearch className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          className="pl-10"
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && applyFilters()}
          placeholder="Search users..."
          value={search}
        />
      </div>

      <div className="flex items-center gap-2">
        <Select onValueChange={setRole} value={role}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="moderator">Moderator</SelectItem>
            <SelectItem value="user">User</SelectItem>
          </SelectContent>
        </Select>

        <Select onValueChange={setStatus} value={status}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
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
