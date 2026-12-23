import { Link, useRouter } from "@tanstack/react-router";
import {
  EllipsisVertical,
  ExternalLink,
  SquarePen,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";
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
        await router.invalidate();
      } else {
        toast.error(result.error || "Failed to update project");
      }
    } catch {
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
        await router.invalidate();
      } else {
        toast.error(result.error || "Failed to delete project");
      }
    } catch {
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
          <Button
            aria-label={`Actions for ${project.title}`}
            disabled={isLoading}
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
              params={{ slug: project.slug }}
              target="_blank"
              to="/project/$slug"
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              View Project
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem onClick={onEdit}>
            <SquarePen className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>

          <DropdownMenuItem onClick={handleToggleFeatured}>
            {project.featured ? (
              <>
                <StarOff className="mr-2 h-4 w-4" />
                Unfeature
              </>
            ) : (
              <>
                <Star className="mr-2 h-4 w-4" />
                Feature
              </>
            )}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setShowDeleteDialog(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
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
              disabled={isLoading}
              onClick={handleDelete}
              variant="destructive"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
