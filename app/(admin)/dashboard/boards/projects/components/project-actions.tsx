"use client";

import {
  IconDotsVertical,
  IconEdit,
  IconExternalLink,
  IconStar,
  IconStarOff,
  IconTrash,
} from "@tabler/icons-react";
import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AdminProject } from "@/lib/actions/admin/projects";
import {
  adminDeleteProjectFn,
  toggleProjectFeaturedFn,
} from "@/lib/actions/admin/projects.functions";

interface ProjectActionsProps {
  onEdit: () => void;
  project: AdminProject;
}

export function ProjectActions({ project, onEdit }: ProjectActionsProps) {
  const router = useRouter();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleToggleFeatured = async () => {
    setIsLoading(true);
    try {
      const result = await toggleProjectFeaturedFn({
        data: { projectId: project.id, featured: !project.featured },
      });
      if (result.success) {
        toast.success(
          project.featured ? "Project unfeatured" : "Project featured"
        );
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to update project");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      const result = await adminDeleteProjectFn({
        data: { projectId: project.id },
      });
      if (result.success) {
        toast.success("Project deleted successfully");
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to delete project");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setIsLoading(false);
      setShowDeleteDialog(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button disabled={isLoading} size="sm" variant="ghost">
            <IconDotsVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link
              className="flex items-center"
              params={{ slug: project.slug }}
              target="_blank"
              to="/project/$slug"
            >
              <IconExternalLink className="mr-2 h-4 w-4" />
              View Project
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem onClick={onEdit}>
            <IconEdit className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>

          <DropdownMenuItem onClick={handleToggleFeatured}>
            {project.featured ? (
              <>
                <IconStarOff className="mr-2 h-4 w-4" />
                Unfeature
              </>
            ) : (
              <>
                <IconStar className="mr-2 h-4 w-4" />
                Feature
              </>
            )}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setShowDeleteDialog(true)}
          >
            <IconTrash className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog onOpenChange={setShowDeleteDialog} open={showDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the project &quot;{project.title}
              &quot; and all associated comments, likes, and views. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              disabled={isLoading}
              onClick={handleDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
