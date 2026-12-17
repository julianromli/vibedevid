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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { AdminUser } from "@/lib/actions/admin/users";
import { updateUserRoleFn } from "@/lib/actions/admin/users.functions";

interface UserRoleDialogProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  user: AdminUser;
}

export function UserRoleDialog({
  user,
  open,
  onOpenChange,
}: UserRoleDialogProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState(String(user.role));

  const handleSubmit = async () => {
    setIsLoading(true);

    try {
      const result = await updateUserRoleFn({
        data: { userId: user.id, role: Number.parseInt(selectedRole) },
      });

      if (result.success) {
        toast.success("User role updated successfully");
        onOpenChange(false);
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to update role");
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
          <DialogTitle>Edit User Role</DialogTitle>
          <DialogDescription>
            Change the role for {user.display_name} (@{user.username})
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <RadioGroup onValueChange={setSelectedRole} value={selectedRole}>
            <div className="flex items-center space-x-2 rounded-lg border p-4">
              <RadioGroupItem id="admin" value="0" />
              <div className="flex-1">
                <Label className="font-medium" htmlFor="admin">
                  Admin
                </Label>
                <p className="text-muted-foreground text-sm">
                  Full access to all admin features
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 rounded-lg border p-4">
              <RadioGroupItem id="moderator" value="1" />
              <div className="flex-1">
                <Label className="font-medium" htmlFor="moderator">
                  Moderator
                </Label>
                <p className="text-muted-foreground text-sm">
                  Can moderate content and manage users
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 rounded-lg border p-4">
              <RadioGroupItem id="user" value="2" />
              <div className="flex-1">
                <Label className="font-medium" htmlFor="user">
                  User
                </Label>
                <p className="text-muted-foreground text-sm">
                  Standard user with limited permissions
                </p>
              </div>
            </div>
          </RadioGroup>
        </div>

        <DialogFooter>
          <Button
            disabled={isLoading}
            onClick={() => onOpenChange(false)}
            variant="outline"
          >
            Cancel
          </Button>
          <Button disabled={isLoading} onClick={handleSubmit}>
            {isLoading ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
