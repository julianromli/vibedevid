import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import {
  Calendar,
  Edit,
  Eye,
  FileText,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Footer } from "@/components/ui/footer";
import { Navbar } from "@/components/ui/navbar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocale } from "@/hooks/use-locale";
import { deleteBlogPostFn } from "@/lib/actions/blog.functions";
import { formatDisplayDate } from "@/lib/date-format";

interface Post {
  cover_image?: string;
  created_at: string;
  excerpt?: string;
  id: string;
  published_at: string | null;
  slug: string;
  status: "published" | "draft" | "archived";
  title: string;
  view_count: number;
}

/** Status tabs; the server filters by the one in the URL (`?status=`). */
export const POST_STATUS_FILTERS = [
  "all",
  "published",
  "draft",
  "archived",
] as const;

type PostStatusFilter = (typeof POST_STATUS_FILTERS)[number];

function isPostStatusFilter(value: string): value is PostStatusFilter {
  return (POST_STATUS_FILTERS as readonly string[]).includes(value);
}

interface PostDashboardClientProps {
  page: number;
  posts: Post[];
  status: PostStatusFilter;
  totalPages: number;
}

export function PostDashboardClient({
  page,
  posts,
  status,
  totalPages,
}: PostDashboardClientProps) {
  const router = useRouter();
  const navigate = useNavigate({ from: "/dashboard/posts" });
  const { t } = useTranslation("common");
  const locale = useLocale();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const showStatus = (next: PostStatusFilter) =>
    navigate({ search: { status: next, page: 1 } });

  const handleDelete = async () => {
    if (!deleteId) {
      return;
    }

    try {
      const result = await deleteBlogPostFn({ data: { id: deleteId } });
      if (result.success) {
        toast.success("Post deleted");
        await router.invalidate();
      } else {
        toast.error(result.error || "Failed to delete");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setDeleteId(null);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) {
      return "-";
    }
    return formatDisplayDate(dateStr, locale, "medium");
  };

  const getStatusColor = (postStatus: string) => {
    switch (postStatus) {
      case "published":
        return "default";
      case "draft":
        return "secondary";
      case "archived":
        return "outline";
      default:
        return "outline";
    }
  };

  return (
    <div className="bg-background min-h-svh">
      <Navbar showNavigation={true} />
      <main
        className="pt-28 pb-16 outline-none"
        id="main-content"
        tabIndex={-1}
      >
        <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Your Posts</h1>
              <p className="text-muted-foreground">
                Manage your blog posts and track their performance.
              </p>
            </div>
            <Button asChild>
              <Link to="/blog/editor">
                <Plus className="mr-2 h-4 w-4" /> New Post
              </Link>
            </Button>
          </div>

          <Tabs
            onValueChange={(value) => {
              if (isPostStatusFilter(value)) {
                showStatus(value);
              }
            }}
            value={status}
          >
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="published">Published</TabsTrigger>
              <TabsTrigger value="draft">Drafts</TabsTrigger>
              <TabsTrigger value="archived">Archived</TabsTrigger>
            </TabsList>

            <div className="mt-6">
              {posts.length === 0 ? (
                <div className="animate-in fade-in-50 flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                  <div className="bg-muted mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full">
                    <FileText className="text-muted-foreground h-6 w-6" />
                  </div>
                  <p className="mb-2 text-lg font-medium">No posts found</p>
                  <p className="text-muted-foreground mb-4">
                    You haven't created any posts in this category yet.
                  </p>
                  {status !== "all" && (
                    <Button onClick={() => showStatus("all")} variant="outline">
                      View All Posts
                    </Button>
                  )}
                  {status === "all" && (
                    <Button asChild variant="outline">
                      <Link to="/blog/editor">Create your first post</Link>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="bg-card flex flex-col divide-y rounded-md border">
                  {posts.map((post) => (
                    <div
                      className="group hover:bg-muted/30 flex flex-col gap-4 p-6 transition-colors sm:flex-row sm:items-start sm:gap-6"
                      key={post.id}
                    >
                      {/* Content Section */}
                      <div className="flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            className="hover:text-primary line-clamp-2 text-xl font-bold transition-colors"
                            params={{ slug: post.slug }}
                            to="/blog/editor/$slug"
                          >
                            {post.title}
                          </Link>
                          <Badge
                            className="shrink-0 capitalize"
                            variant={getStatusColor(post.status)}
                          >
                            {post.status}
                          </Badge>
                        </div>

                        {post.excerpt ? (
                          <p className="text-muted-foreground line-clamp-2 md:line-clamp-3">
                            {post.excerpt}
                          </p>
                        ) : (
                          <p className="text-muted-foreground/60 text-sm italic">
                            No description provided.
                          </p>
                        )}

                        <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />
                            {post.status === "published"
                              ? "Published"
                              : "Created"}
                            :{" "}
                            <span className="text-foreground font-medium">
                              {formatDate(post.published_at || post.created_at)}
                            </span>
                          </span>

                          {post.status === "published" && (
                            <span className="flex items-center gap-1.5">
                              <Eye className="h-3.5 w-3.5" />
                              <span className="text-foreground font-medium">
                                {post.view_count}
                              </span>{" "}
                              views
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Thumbnail Section */}
                      {post.cover_image ? (
                        <div className="bg-muted relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border sm:w-48">
                          <Image
                            alt={post.title}
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                            layout="fullWidth"
                            src={post.cover_image}
                          />
                        </div>
                      ) : null}

                      {/* Actions Section */}
                      <div className="flex items-center gap-1 self-start sm:ml-2">
                        <Button
                          asChild
                          className="text-muted-foreground hover:text-foreground h-8 w-8"
                          size="icon"
                          variant="ghost"
                        >
                          <Link
                            params={{ slug: post.slug }}
                            to="/blog/editor/$slug"
                          >
                            <Edit className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                          </Link>
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              className="text-muted-foreground hover:text-foreground h-8 w-8"
                              size="icon"
                              variant="ghost"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">More</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {post.status === "published" && (
                              <DropdownMenuItem asChild>
                                <Link
                                  params={{ slug: post.slug }}
                                  target="_blank"
                                  to="/blog/$slug"
                                >
                                  <Eye className="mr-2 h-4 w-4" /> View Live
                                </Link>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDeleteId(post.id)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Tabs>

          {totalPages > 1 ? (
            <nav
              aria-label={t("pagination")}
              className="flex items-center justify-center gap-3"
            >
              {page > 1 ? (
                <Button asChild variant="outline">
                  <Link
                    search={{ status, page: page - 1 }}
                    to="/dashboard/posts"
                  >
                    {t("previousPage")}
                  </Link>
                </Button>
              ) : null}
              <span className="text-muted-foreground text-sm tabular-nums">
                {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Button asChild variant="outline">
                  <Link
                    search={{ status, page: page + 1 }}
                    to="/dashboard/posts"
                  >
                    {t("nextPage")}
                  </Link>
                </Button>
              ) : null}
            </nav>
          ) : null}

          <AlertDialog
            onOpenChange={(open) => !open && setDeleteId(null)}
            open={!!deleteId}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete
                  your blog post and remove all associated data.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} variant="destructive">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </main>
      <Footer />
    </div>
  );
}
