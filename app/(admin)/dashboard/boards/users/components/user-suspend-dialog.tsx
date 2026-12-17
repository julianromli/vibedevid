"use client";

import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AdminUser } from "@/lib/actions/admin/users";
import { suspendUserFn } from "@/lib/actions/admin/users.functions";

interface UserSuspendDialogProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  user: AdminUser;
}

export function UserSuspendDialog({
  user,
  open,
  onOpenChange,
}: UserSuspendDialogProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [reason, setReason] = useState("");

  const handleSubmit = async () => {
    setIsLoading(true);

    try {
      const result = await suspendUserFn({
        data: { userId: user.id, suspended: !user.is_suspended, reason },
      });

      if (result.success) {
        toast.success(
          user.is_suspended
            ? "User unsuspended successfully"
            : "User suspended successfully"
        );
        onOpenChange(false);
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to update suspension status");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {user.is_suspended ? "Unsuspend User" : "Suspend User"}
          </DialogTitle>
          <DialogDescription>
            {user.is_suspended
              ? `Restore ${user.display_name}'s account access.`
              : `Suspend ${user.display_name}'s account and prevent them from accessing the platform.`}
          </DialogDescription>
        </DialogHeader>

        {!user.is_suspended && (
          <div className="space-y-2 py-4">
            <Label htmlFor="reason">Reason for suspension (optional)</Label>
            <Textarea
              id="reason"
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter the reason for suspension..."
              rows={3}
              value={reason}
            />
          </div>
        )}

        <DialogFooter>
          <Button
            disabled={isLoading}
            onClick={() => onOpenChange(false)}
            variant="outline"
          >
            Cancel
          </Button>
          <Button
            disabled={isLoading}
            onClick={handleSubmit}
            variant={user.is_suspended ? "default" : "destructive"}
          >
            {isLoading
              ? "Processing..."
              : user.is_suspended
                ? "Unsuspend User"
                : "Suspend User"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
