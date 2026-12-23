import { Link } from "@tanstack/react-router";
import { Flag, Loader2, MessageCircle, Send } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/ui/user-avatar";
import { UserDisplayName } from "@/components/ui/user-display-name";
import {
  createCommentFn,
  reportCommentFn,
} from "@/lib/actions/comments.functions";
import type { Comment, CommentSectionProps } from "@/types/comments";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "now", "5 minutes ago", "yesterday", … in the app locale; a date after a week. */
function formatTimestamp(dateString: string, locale: string): string {
  const date = new Date(dateString);
  const ageSeconds = (Date.now() - date.getTime()) / 1000;
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  if (ageSeconds < MINUTE) {
    return relative.format(0, "second");
  }
  if (ageSeconds < HOUR) {
    return relative.format(-Math.floor(ageSeconds / MINUTE), "minute");
  }
  if (ageSeconds < DAY) {
    return relative.format(-Math.floor(ageSeconds / HOUR), "hour");
  }
  if (ageSeconds < 7 * DAY) {
    return relative.format(-Math.floor(ageSeconds / DAY), "day");
  }
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}

/**
 * Unified CommentSection component for both Blog and Project pages
 *
 * Features:
 * - Server-side prefetch with initialComments
 * - Guest commenting (configurable)
 * - Report feature for moderation
 * - Loading states with spinner
 * - Comment count display
 * - Toast notifications
 * - Card-based UI
 * - Newest first ordering
 */
export function CommentSection({
  entityType,
  entityId,
  initialComments,
  isLoggedIn,
  currentUser,
  allowGuest = false,
}: CommentSectionProps) {
  const { i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [newComment, setNewComment] = useState("");
  const [guestName, setGuestName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportingId, setReportingId] = useState<string | null>(null);

  const canSubmit = isLoggedIn
    ? newComment.trim().length >= 2
    : allowGuest &&
      newComment.trim().length >= 2 &&
      guestName.trim().length >= 2;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // requestSubmit() from Cmd/Ctrl+Enter ignores the disabled button, so guard here.
    if (!canSubmit || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createCommentFn({
        data: {
          entityType,
          entityId,
          content: newComment.trim(),
          guestName: isLoggedIn ? undefined : guestName.trim(),
        },
      });

      if (result.success) {
        setNewComment("");
        if (!isLoggedIn) {
          setGuestName("");
        }
        toast.success("Comment posted successfully");
        const { comment } = result;
        if (comment) {
          setComments((current) => [comment, ...current]);
        }
      } else {
        toast.error(result.error ?? "Failed to post comment");
      }
    } catch {
      toast.error("Failed to post comment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReport = async (commentId: string) => {
    if (!isLoggedIn) {
      toast.error("You must be logged in to report comments");
      return;
    }

    setReportingId(commentId);
    try {
      const result = await reportCommentFn({
        data: { commentId, reason: "inappropriate" },
      });
      if (result.success) {
        toast.success("Comment reported for review");
      } else {
        toast.error(result.error ?? "Failed to report comment");
      }
    } catch {
      toast.error("Failed to report comment");
    } finally {
      setReportingId(null);
    }
  };

  let commentPlaceholder = "Sign in to leave a comment";
  if (isLoggedIn) {
    commentPlaceholder = `Share your thoughts${currentUser?.name ? `, ${currentUser.name}` : ""}...`;
  } else if (allowGuest) {
    commentPlaceholder = "Share your thoughts...";
  }

  return (
    <section className="space-y-6">
      {/* Header with count */}
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-xl font-semibold">
          <MessageCircle className="h-5 w-5" />
          Comments ({comments.length})
        </h3>
      </div>

      {/* Comment Form */}
      <Card>
        <CardContent className="p-4">
          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Guest name input (only when not logged in and guest allowed) */}
            {!isLoggedIn && allowGuest && (
              <div className="space-y-2">
                <Label htmlFor="guest-comment-name">Your name</Label>
                <Input
                  autoComplete="name"
                  id="guest-comment-name"
                  maxLength={50}
                  name="guestName"
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Alex"
                  type="text"
                  value={guestName}
                />
              </div>
            )}

            {/* Comment textarea */}
            <Textarea
              aria-label="Comment"
              className="min-h-[100px] resize-none"
              disabled={!(isLoggedIn || allowGuest)}
              maxLength={2000}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => {
                // Cmd/Ctrl+Enter posts; plain Enter still makes a new line.
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={commentPlaceholder}
              value={newComment}
            />

            {/* Submit button or sign in prompt */}
            <div className="flex items-center justify-between">
              {isLoggedIn || allowGuest ? (
                <div /> // Spacer
              ) : (
                <p className="text-muted-foreground text-sm">
                  <Link
                    className="text-primary hover:underline"
                    to="/user/auth"
                  >
                    Sign in
                  </Link>{" "}
                  to leave a comment
                </p>
              )}

              <Button disabled={!canSubmit || isSubmitting} type="submit">
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Posting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Post Comment
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Comments List */}
      <div className="space-y-4">
        {comments.length === 0 ? (
          <div className="py-8 text-center">
            <MessageCircle className="text-muted-foreground mx-auto mb-4 h-12 w-12" />
            <p className="text-muted-foreground">
              No comments yet. Be the first to share your thoughts!
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <Card key={comment.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <UserAvatar
                    size="sm"
                    user={{
                      name: comment.author?.displayName ?? "Anonymous",
                      avatar: comment.isGuest
                        ? undefined
                        : (comment.author?.avatarUrl ?? undefined),
                    }}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <UserDisplayName
                          className="text-sm font-medium"
                          name={comment.author?.displayName ?? "Anonymous"}
                          role={comment.author?.role ?? null}
                        />
                        {comment.isGuest ? (
                          <span className="text-muted-foreground bg-muted rounded px-2 py-0.5 text-xs">
                            Guest
                          </span>
                        ) : null}
                        {/* Relative to "now", which differs between SSR and hydration. */}
                        <time
                          className="text-muted-foreground text-xs"
                          dateTime={comment.createdAt}
                          suppressHydrationWarning
                        >
                          {formatTimestamp(comment.createdAt, locale)}
                        </time>
                      </div>

                      {/* Report button (only for logged in users) */}
                      {isLoggedIn ? (
                        <Button
                          aria-label="Report comment"
                          className="h-8 w-8"
                          disabled={reportingId === comment.id}
                          onClick={() => handleReport(comment.id)}
                          size="icon"
                          variant="ghost"
                        >
                          {reportingId === comment.id ? (
                            <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
                          ) : (
                            <Flag className="text-muted-foreground h-4 w-4" />
                          )}
                        </Button>
                      ) : null}
                    </div>

                    <p className="text-foreground break-words whitespace-pre-wrap">
                      {comment.content}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </section>
  );
}
