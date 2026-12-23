import { useRouter } from "@tanstack/react-router";
import { EllipsisVertical, Eye, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ReportedComment } from "@/lib/actions/admin/comments";
import { takeActionOnReportFn } from "@/lib/actions/admin/comments.functions";

interface ReportActionsProps {
  onView: () => void;
  report: ReportedComment;
}

export function ReportActions({ report, onView }: ReportActionsProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleAction = async (action: "delete" | "dismiss") => {
    setIsLoading(true);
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
        await router.invalidate();
      } else {
        toast.error(result.error || "Failed to process report");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label="Report actions"
          disabled={isLoading}
          size="sm"
          variant="ghost"
        >
          <EllipsisVertical aria-hidden="true" className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onView}>
          <Eye className="mr-2 h-4 w-4" />
          View Details
        </DropdownMenuItem>

        {report.status === "pending" && (
          <>
            <DropdownMenuSeparator />

            <DropdownMenuItem onClick={() => handleAction("delete")}>
              <Trash2 className="text-destructive mr-2 h-4 w-4" />
              <span className="text-destructive">Delete Comment</span>
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleAction("dismiss")}>
              <X className="mr-2 h-4 w-4" />
              Dismiss Report
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
