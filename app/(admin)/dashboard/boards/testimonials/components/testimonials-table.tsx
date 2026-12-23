import { useRouter } from "@tanstack/react-router";
import { Quote } from "lucide-react";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import type {
  AdminTestimonial,
  AdminTestimonialsFilter,
} from "@/lib/actions/testimonials";
import {
  approveTestimonialFn,
  rejectTestimonialFn,
  unpublishTestimonialFn,
} from "@/lib/actions/testimonials.functions";

function statusBadge(status: AdminTestimonial["status"]) {
  if (status === "pending") {
    return <Badge className="bg-yellow-500/10 text-yellow-600">Pending</Badge>;
  }
  if (status === "approved") {
    return <Badge className="bg-green-500/10 text-green-600">Approved</Badge>;
  }
  return <Badge variant="outline">Rejected</Badge>;
}

function filterTitle(status: AdminTestimonialsFilter): string {
  if (status === "all") {
    return "All testimonials";
  }
  if (status === "approved") {
    return "Approved testimonials";
  }
  if (status === "rejected") {
    return "Rejected testimonials";
  }
  return "Pending testimonials";
}

/** Approve and reject change what the homepage shows, so both ask first. */
const CONFIRMED_ACTIONS = {
  approve: {
    title: "Approve this testimonial?",
    description: (name: string) =>
      `The testimonial from ${name} will be shown on the homepage.`,
    label: "Approve",
    run: approveTestimonialFn,
    success: "Testimonial approved",
    destructive: false,
  },
  reject: {
    title: "Reject this testimonial?",
    description: (name: string) =>
      `The testimonial from ${name} will not be shown on the homepage.`,
    label: "Reject",
    run: rejectTestimonialFn,
    success: "Testimonial rejected",
    destructive: true,
  },
} as const;

type ConfirmedAction = keyof typeof CONFIRMED_ACTIONS;

const WHITESPACE_RUN = /\s+/u;

function initials(name: string): string {
  const parts = name.trim().split(WHITESPACE_RUN).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function TestimonialsTable({
  testimonials,
  status,
}: {
  testimonials: AdminTestimonial[];
  status: AdminTestimonialsFilter;
}) {
  const router = useRouter();
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [pendingConfirm, setPendingConfirm] = useState<{
    action: ConfirmedAction;
    item: AdminTestimonial;
  } | null>(null);
  const confirm = pendingConfirm
    ? CONFIRMED_ACTIONS[pendingConfirm.action]
    : null;

  async function runAction(
    id: string,
    action: typeof approveTestimonialFn,
    successMessage: string
  ) {
    setProcessingIds((prev) => new Set(prev).add(id));
    try {
      const result = await action({ data: { id } });
      if (result.success) {
        toast.success(successMessage);
        await router.invalidate();
        return;
      }
      toast.error(result.error || "The update failed");
    } catch {
      toast.error("The update failed");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  const title = filterTitle(status);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {testimonials.length} testimonial
          {testimonials.length === 1 ? "" : "s"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {testimonials.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Quote className="text-muted-foreground mb-4" size={48} />
            <div className="text-muted-foreground font-medium">
              No testimonials
            </div>
            <div className="text-muted-foreground mt-1 text-sm">
              New submissions from /testimonial appear here
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Person</TableHead>
                  <TableHead>Testimonial</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {testimonials.map((item) => {
                  const isProcessing = processingIds.has(item.id);
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage
                              alt={item.fullName}
                              src={item.avatarUrl}
                            />
                            <AvatarFallback>
                              {initials(item.fullName)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{item.fullName}</div>
                            <div className="text-muted-foreground text-xs">
                              {item.role}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-sm">
                        <p className="line-clamp-3 text-sm" title={item.body}>
                          {item.body}
                        </p>
                      </TableCell>
                      <TableCell>{statusBadge(item.status)}</TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString("id-ID")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {item.status === "pending" ? (
                            <>
                              <Button
                                className="transition-transform active:scale-[0.98]"
                                disabled={isProcessing}
                                onClick={() =>
                                  setPendingConfirm({ action: "approve", item })
                                }
                                size="sm"
                              >
                                Approve
                              </Button>
                              <Button
                                className="transition-transform active:scale-[0.98]"
                                disabled={isProcessing}
                                onClick={() =>
                                  setPendingConfirm({ action: "reject", item })
                                }
                                size="sm"
                                variant="destructive"
                              >
                                Reject
                              </Button>
                            </>
                          ) : null}
                          {item.status === "approved" ? (
                            <Button
                              className="transition-transform active:scale-[0.98]"
                              disabled={isProcessing}
                              onClick={() =>
                                void runAction(
                                  item.id,
                                  unpublishTestimonialFn,
                                  "Testimonial unpublished"
                                )
                              }
                              size="sm"
                              variant="outline"
                            >
                              Unpublish
                            </Button>
                          ) : null}
                          {item.status === "rejected" ? (
                            <Button
                              className="transition-transform active:scale-[0.98]"
                              disabled={isProcessing}
                              onClick={() =>
                                setPendingConfirm({ action: "approve", item })
                              }
                              size="sm"
                            >
                              Approve
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <AlertDialog
        onOpenChange={(open) => !open && setPendingConfirm(null)}
        open={pendingConfirm !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingConfirm && confirm
                ? confirm.description(pendingConfirm.item.fullName)
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                pendingConfirm &&
                confirm &&
                void runAction(
                  pendingConfirm.item.id,
                  confirm.run,
                  confirm.success
                )
              }
              variant={confirm?.destructive ? "destructive" : "default"}
            >
              {confirm?.label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
