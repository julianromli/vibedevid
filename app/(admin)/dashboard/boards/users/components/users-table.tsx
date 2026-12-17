"use client";

import {
  IconFolder,
  IconHeart,
  IconMessageCircle,
  IconNews,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminUser } from "@/lib/actions/admin/users";
import { UserActions } from "./user-actions";
import { UserRoleDialog } from "./user-role-dialog";
import { UserStats } from "./user-stats";
import { UserSuspendDialog } from "./user-suspend-dialog";

interface UsersTableProps {
  currentPage: number;
  totalCount: number;
  users: AdminUser[];
}

export function UsersTable({
  users,
  totalCount,
  currentPage,
}: UsersTableProps) {
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [suspendingUser, setSuspendingUser] = useState<AdminUser | null>(null);
  const [viewingStats, setViewingStats] = useState<AdminUser | null>(null);

  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border py-12 text-center">
        <p className="text-muted-foreground">No users found</p>
      </div>
    );
  }

  const getRoleBadge = (role: number) => {
    switch (role) {
      case 0:
        return <Badge className="bg-red-500/10 text-red-600">Admin</Badge>;
      case 1:
        return (
          <Badge className="bg-blue-500/10 text-blue-600">Moderator</Badge>
        );
      case 2:
        return <Badge variant="secondary">User</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Stats</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage
                        alt={user.display_name}
                        src={user.avatar_url || ""}
                      />
                      <AvatarFallback>{user.display_name[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <Link
                        className="font-medium hover:underline"
                        params={{ username: user.username }}
                        to="/$username"
                      >
                        {user.display_name}
                      </Link>
                      <p className="text-muted-foreground text-sm">
                        @{user.username}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {user.email}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{getRoleBadge(user.role)}</TableCell>
                <TableCell>
                  <div className="text-muted-foreground flex items-center gap-3 text-sm">
                    <button
                      className="hover:text-foreground flex items-center gap-1 transition-colors"
                      onClick={() => setViewingStats(user)}
                      type="button"
                    >
                      <IconFolder className="h-3.5 w-3.5" />
                      {user.stats.projects_count}
                    </button>
                    <span className="flex items-center gap-1">
                      <IconNews className="h-3.5 w-3.5" />
                      {user.stats.posts_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconMessageCircle className="h-3.5 w-3.5" />
                      {user.stats.comments_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconHeart className="h-3.5 w-3.5" />
                      {user.stats.likes_received}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  {user.is_suspended ? (
                    <Badge variant="destructive">Suspended</Badge>
                  ) : (
                    <Badge className="bg-green-500/10 text-green-600">
                      Active
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-muted-foreground text-sm">
                    {new Date(user.joined_at).toLocaleDateString()}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <UserActions
                    onEditRole={() => setEditingUser(user)}
                    onSuspend={() => setSuspendingUser(user)}
                    onViewStats={() => setViewingStats(user)}
                    user={user}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between py-4">
        <div className="text-muted-foreground text-sm">
          Showing {users.length} of {totalCount} users
        </div>
        <div className="flex items-center gap-2">
          <Button
            disabled={currentPage <= 1}
            onClick={() => {
              const params = new URLSearchParams(window.location.search);
              params.set("page", String(currentPage - 1));
              window.location.search = params.toString();
            }}
            size="sm"
            variant="outline"
          >
            Previous
          </Button>
          <Button
            disabled={users.length < 20}
            onClick={() => {
              const params = new URLSearchParams(window.location.search);
              params.set("page", String(currentPage + 1));
              window.location.search = params.toString();
            }}
            size="sm"
            variant="outline"
          >
            Next
          </Button>
        </div>
      </div>

      {editingUser ? (
        <UserRoleDialog
          onOpenChange={(open: boolean) => !open && setEditingUser(null)}
          open={!!editingUser}
          user={editingUser}
        />
      ) : null}

      {suspendingUser ? (
        <UserSuspendDialog
          onOpenChange={(open: boolean) => !open && setSuspendingUser(null)}
          open={!!suspendingUser}
          user={suspendingUser}
        />
      ) : null}

      {viewingStats ? (
        <UserStats
          onOpenChange={(open: boolean) => !open && setViewingStats(null)}
          open={!!viewingStats}
          user={viewingStats}
        />
      ) : null}
    </>
  );
}
