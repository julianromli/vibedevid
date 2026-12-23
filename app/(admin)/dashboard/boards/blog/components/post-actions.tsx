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
import type { AdminPost } from "@/lib/actions/admin/posts";
import {
  adminDeletePostFn,
  togglePostFeaturedFn,
} from "@/lib/actions/admin/posts.functions";

interface PostActionsProps {
  onEdit: () => void;
  post: AdminPost;
}

export function PostActions({ post, onEdit }: PostActionsProps) {
  const router = useRouter();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleToggleFeatured = async () => {
    setIsLoading(true);
    try {
      const result = await togglePostFeaturedFn({
        data: { postId: post.id, featured: !post.featured },
      });
      if (result.success) {
        toast.success(post.featured ? "Post unfeatured" : "Post featured");
        await router.invalidate();
      } else {
        toast.error(result.error || "Failed to update post");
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
      const result = await adminDeletePostFn({ data: { postId: post.id } });
      if (result.success) {
        toast.success("Post deleted successfully");
        await router.invalidate();
      } else {
        toast.error(result.error || "Failed to delete post");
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
            aria-label={`Actions for ${post.title}`}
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
              params={{ slug: post.slug }}
              target="_blank"
              to="/blog/$slug"
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              View Post
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem onClick={onEdit}>
            <SquarePen className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>

          <DropdownMenuItem onClick={handleToggleFeatured}>
            {post.featured ? (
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
              This will permanently delete the post &quot;{post.title}&quot; and
              all associated comments and likes. This action cannot be undone.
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
