import { IconCalendarEvent } from "@tabler/icons-react";
import { useRouter } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { approveEventFn, rejectEventFn } from "@/lib/actions/events.functions";
import type { AIEvent } from "@/types/events";

interface PendingEventsTableProps {
  events: AIEvent[];
}

export function PendingEventsTable({ events }: PendingEventsTableProps) {
  const router = useRouter();
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [eventToReject, setEventToReject] = useState<AIEvent | null>(null);

  function clearProcessing(eventId: string) {
    setProcessingIds((prev) => {
      const next = new Set(prev);
      next.delete(eventId);
      return next;
    });
  }

  async function handleApprove(eventId: string) {
    setProcessingIds((prev) => new Set(prev).add(eventId));
    try {
      const result = await approveEventFn({ data: { eventId } });
      if (result.success) {
        toast.success("Event approved successfully");
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to approve event");
      }
    } catch {
      toast.error("Failed to approve event");
    } finally {
      clearProcessing(eventId);
    }
  }

  async function handleReject(eventId: string) {
    setEventToReject(null);
    setProcessingIds((prev) => new Set(prev).add(eventId));
    try {
      const result = await rejectEventFn({ data: { eventId } });
      if (result.success) {
        toast.success("Event rejected and deleted");
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to reject event");
      }
    } catch {
      toast.error("Failed to reject event");
    } finally {
      clearProcessing(eventId);
    }
  }

  const columns: ColumnDef<AIEvent>[] = [
    {
      accessorKey: "name",
      header: "Event Name",
      cell: ({ row }) => (
        <div className="font-medium">{row.getValue("name")}</div>
      ),
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => (
        <Badge variant="secondary">{row.getValue("category")}</Badge>
      ),
    },
    {
      accessorKey: "date",
      header: "Event Date",
      cell: ({ row }) => {
        const date = new Date(row.getValue("date"));
        return (
          <div className="text-muted-foreground">
            {date.toLocaleDateString("id-ID")}
          </div>
        );
      },
    },
    {
      accessorKey: "organizer",
      header: "Organizer",
      cell: ({ row }) => <div>{row.getValue("organizer")}</div>,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const event = row.original;
        const isProcessing = processingIds.has(event.id);

        return (
          <div className="flex items-center gap-2">
            <Button
              disabled={isProcessing}
              onClick={() => handleApprove(event.id)}
              size="sm"
              variant="default"
            >
              Approve
            </Button>
            <Button
              disabled={isProcessing}
              onClick={() => setEventToReject(event)}
              size="sm"
              variant="destructive"
            >
              Reject
            </Button>
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data: events,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pending Events</CardTitle>
        <CardDescription>
          {events.length} event{events.length === 1 ? "" : "s"} awaiting
          approval
        </CardDescription>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <IconCalendarEvent
              className="text-muted-foreground mb-4"
              size={48}
            />
            <div className="text-muted-foreground font-medium">
              No pending events
            </div>
            <div className="text-muted-foreground mt-1 text-sm">
              All events have been reviewed
            </div>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      className="h-24 text-center"
                      colSpan={columns.length}
                    >
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <AlertDialog
        onOpenChange={(open) => !open && setEventToReject(null)}
        open={eventToReject !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject this event?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{eventToReject?.name}&quot; will be permanently deleted.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => eventToReject && handleReject(eventToReject.id)}
            >
              Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
