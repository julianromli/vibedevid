import { IconFileText, IconTrash, IconX } from "@tabler/icons-react";
import { Link, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ReportedComment } from "@/lib/actions/admin/comments";
import { takeActionOnReportFn } from "@/lib/actions/admin/comments.functions";

interface CommentPreviewProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  report: ReportedComment;
}

export function CommentPreview({
  report,
  open,
  onOpenChange,
}: CommentPreviewProps) {
  const router = useRouter();
  const handleAction = async (action: "delete" | "dismiss") => {
    try {
      const result = await takeActionOnReportFn({
        data: { reportId: report.id, action },
      });
      if (result.success) {
        toast.success(
          action === "delete"
            ? "Comment deleted and report resolved"
            : "Report dismissed"
        );
        onOpenChange(false);
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to process report");
      }
    } catch {
      toast.error("An error occurred");
    }
  };

  // Public routes are keyed by slug, not by the post UUID / project id.
  let entityUrl: string | null = null;
  if (report.entity_slug) {
    entityUrl =
      report.entity_type === "post"
        ? `/blog/${report.entity_slug}`
        : `/project/${report.entity_slug}`;
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Reported Comment</DialogTitle>
          <DialogDescription>
            Review the reported content and take appropriate action
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-4 rounded-lg border p-4">
            <div className="flex items-start gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={report.comment.author?.avatar_url || ""} />
                <AvatarFallback>
                  {report.comment.author?.display_name[0] || "?"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">
                    {report.comment.author?.display_name || "Unknown"}
                  </span>
                  {report.comment.isGuest ? (
                    <Badge className="text-xs" variant="outline">
                      Guest
                    </Badge>
                  ) : null}
                </div>
                <p className="text-muted-foreground text-sm">
                  {new Date(report.comment.created_at).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="bg-muted rounded-lg p-4">
              <p className="text-sm whitespace-pre-wrap">
                {report.comment.content}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Report Details</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Reported by</p>
                <p>
                  {report.reporter.display_name} (@{report.reporter.username})
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Reason</p>
                <p>{report.reason}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Entity</p>
                <div className="flex items-center gap-1">
                  <IconFileText className="h-3.5 w-3.5" />
                  {entityUrl ? (
                    <Link
                      className="text-primary max-w-[150px] truncate hover:underline"
                      target="_blank"
                      to={entityUrl}
                    >
                      {report.entity_title}
                    </Link>
                  ) : (
                    <span className="max-w-[150px] truncate">
                      {report.entity_title}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <Badge
                  variant={
                    report.status === "pending" ? "default" : "secondary"
                  }
                >
                  {report.status}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {report.status === "pending" && (
          <div className="flex gap-2 border-t pt-4">
            <Button
              className="flex-1"
              onClick={() => handleAction("delete")}
              variant="destructive"
            >
              <IconTrash className="mr-1 h-4 w-4" />
              Delete Comment
            </Button>
            <Button
              className="flex-1"
              onClick={() => handleAction("dismiss")}
              variant="outline"
            >
              <IconX className="mr-1 h-4 w-4" />
              Dismiss Report
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
