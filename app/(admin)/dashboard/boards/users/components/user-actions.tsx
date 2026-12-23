import { Link } from "@tanstack/react-router";
import {
  Ban,
  ChartColumn,
  EllipsisVertical,
  Shield,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AdminUser } from "@/lib/actions/admin/users";

interface UserActionsProps {
  onEditRole: () => void;
  onSuspend: () => void;
  onViewStats: () => void;
  user: AdminUser;
}

export function UserActions({
  user,
  onEditRole,
  onSuspend,
  onViewStats,
}: UserActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={`Actions for ${user.display_name}`}
          size="sm"
          variant="ghost"
        >
          <EllipsisVertical aria-hidden="true" className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link
            className="flex items-center"
            params={{ username: user.username }}
            target="_blank"
            to="/$username"
          >
            <UserCheck className="mr-2 h-4 w-4" />
            View Profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem onClick={onViewStats}>
          <ChartColumn className="mr-2 h-4 w-4" />
          View Stats
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={onEditRole}>
          <Shield className="mr-2 h-4 w-4" />
          Edit Role
        </DropdownMenuItem>

        <DropdownMenuItem
          className={user.is_suspended ? "text-green-600" : "text-destructive"}
          onClick={onSuspend}
        >
          <Ban className="mr-2 h-4 w-4" />
          {user.is_suspended ? "Unsuspend User" : "Suspend User"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
