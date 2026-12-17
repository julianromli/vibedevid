import { IconFileText, IconMessageCircle } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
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
import type { ReportedComment } from "@/lib/actions/admin/comments";
import { DEFAULT_PAGE_SIZE } from "@/lib/actions/admin/schemas";
import { CommentPreview } from "./comment-preview";
import { ReportActions } from "./report-actions";

interface ReportsTableProps {
  currentPage: number;
  reports: ReportedComment[];
  totalCount: number;
}

export function ReportsTable({
  reports,
  totalCount,
  currentPage,
}: ReportsTableProps) {
  const navigate = useNavigate();
  const firstRow = (currentPage - 1) * DEFAULT_PAGE_SIZE + 1;
  const lastRow = Math.min(firstRow + reports.length - 1, totalCount);
  const goToPage = (page: number) => {
    navigate({
      to: "/dashboard",
      search: (prev) => ({ ...prev, page: String(page) }),
    });
  };
  const [viewingReport, setViewingReport] = useState<ReportedComment | null>(
    null
  );

  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border py-12 text-center">
        <IconMessageCircle className="text-muted-foreground mb-4 h-12 w-12" />
        <p className="text-muted-foreground">No reported comments found</p>
        <p className="text-muted-foreground mt-1 text-sm">
          Reports from users will appear here
        </p>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge className="bg-yellow-500/10 text-yellow-600">Pending</Badge>
        );
      case "reviewed":
        return (
          <Badge className="bg-green-500/10 text-green-600">Reviewed</Badge>
        );
      case "dismissed":
        return <Badge variant="outline">Dismissed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Comment</TableHead>
              <TableHead>Reported By</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((report) => (
              <TableRow key={report.id}>
                <TableCell>
                  <div className="flex items-start gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage
                        src={report.comment.author?.avatar_url || ""}
                      />
                      <AvatarFallback>
                        {report.comment.author?.display_name[0] || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="max-w-[200px]">
                      <p className="truncate text-sm">
                        {report.comment.content}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        by {report.comment.author?.display_name || "Unknown"}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">
                      {report.reporter.display_name}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      @{report.reporter.username}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <p className="max-w-[150px] truncate text-sm">
                    {report.reason}
                  </p>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <IconFileText className="text-muted-foreground h-3.5 w-3.5" />
                    <span className="text-muted-foreground max-w-[100px] truncate text-xs">
                      {report.entity_title}
                    </span>
                  </div>
                  <Badge className="mt-1 text-xs" variant="outline">
                    {report.entity_type}
                  </Badge>
                </TableCell>
                <TableCell>{getStatusBadge(report.status)}</TableCell>
                <TableCell>
                  <span className="text-muted-foreground text-sm">
                    {new Date(report.created_at).toLocaleDateString()}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <ReportActions
                    onView={() => setViewingReport(report)}
                    report={report}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between py-4">
        <div className="text-muted-foreground text-sm">
          {totalCount === 0
            ? "No reports"
            : `Showing ${firstRow}–${lastRow} of ${totalCount} reports`}
        </div>
        <div className="flex items-center gap-2">
          <Button
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            size="sm"
            variant="outline"
          >
            Previous
          </Button>
          <Button
            disabled={currentPage * DEFAULT_PAGE_SIZE >= totalCount}
            onClick={() => goToPage(currentPage + 1)}
            size="sm"
            variant="outline"
          >
            Next
          </Button>
        </div>
      </div>

      {viewingReport ? (
        <CommentPreview
          onOpenChange={(open: boolean) => !open && setViewingReport(null)}
          open={!!viewingReport}
          report={viewingReport}
        />
      ) : null}
    </>
  );
}
