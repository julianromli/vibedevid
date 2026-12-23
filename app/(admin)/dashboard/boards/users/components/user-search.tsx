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

const BOARD_TAB: DashboardTabValue = "users";
const ROLE_FILTERS = ["admin", "moderator", "user"] as const;
const STATUS_FILTERS = ["active", "suspended"] as const;

export function UserSearch() {
  const navigate = useNavigate();
  const { search, role, status } = useSearch({ from: "/_admin/dashboard" });

  const applyFilters = (filters: {
    search?: string;
    role?: typeof role;
    status?: typeof status;
  }) =>
    navigate({
      to: "/dashboard",
      search: (prev) => ({
        ...prev,
        ...filters,
        tab: BOARD_TAB,
        page: undefined,
      }),
    });

  const hasFilters = search || role || status;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <FilterSearch
        label="Search users"
        onSearch={(value) => applyFilters({ search: value })}
        value={search}
      />

      <div className="flex items-center gap-2">
        <Select
          onValueChange={(value) =>
            applyFilters({ role: ROLE_FILTERS.find((r) => r === value) })
          }
          value={role ?? "all"}
        >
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
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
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
