import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { DEFAULT_PAGE_SIZE } from "@/lib/actions/admin/schemas";

interface TablePaginationProps {
  currentPage: number;
  /** Plural noun for the summary, e.g. "projects". */
  noun: string;
  /** Rows on this page. */
  rowCount: number;
  totalCount: number;
}

/** "Showing 1–20 of 57" plus Previous/Next links that keep the other filters. */
export function TablePagination({
  currentPage,
  noun,
  rowCount,
  totalCount,
}: TablePaginationProps) {
  const firstRow = (currentPage - 1) * DEFAULT_PAGE_SIZE + 1;
  const lastRow = Math.min(firstRow + rowCount - 1, totalCount);

  return (
    <div className="flex items-center justify-between py-4">
      <div className="text-muted-foreground text-sm">
        {totalCount === 0
          ? `No ${noun}`
          : `Showing ${firstRow}–${lastRow} of ${totalCount} ${noun}`}
      </div>
      <div className="flex items-center gap-2">
        <PageLink disabled={currentPage <= 1} page={currentPage - 1}>
          Previous
        </PageLink>
        <PageLink
          disabled={currentPage * DEFAULT_PAGE_SIZE >= totalCount}
          page={currentPage + 1}
        >
          Next
        </PageLink>
      </div>
    </div>
  );
}

function PageLink({
  children,
  disabled,
  page,
}: {
  children: string;
  disabled: boolean;
  page: number;
}) {
  if (disabled) {
    return (
      <Button disabled size="sm" variant="outline">
        {children}
      </Button>
    );
  }
  return (
    <Button asChild size="sm" variant="outline">
      <Link search={(prev) => ({ ...prev, page })} to="/dashboard">
        {children}
      </Link>
    </Button>
  );
}
