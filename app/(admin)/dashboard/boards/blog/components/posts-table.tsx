import { IconClock, IconEye } from "@tabler/icons-react";
import { Link, useNavigate } from "@tanstack/react-router";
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
import type { AdminPost } from "@/lib/actions/admin/posts";
import { DEFAULT_PAGE_SIZE } from "@/lib/actions/admin/schemas";
import { PostActions } from "./post-actions";
import { PostEditDialog } from "./post-edit-dialog";

interface PostsTableProps {
  currentPage: number;
  posts: AdminPost[];
  totalCount: number;
}

export function PostsTable({
  posts,
  totalCount,
  currentPage,
}: PostsTableProps) {
  const navigate = useNavigate();
  const firstRow = (currentPage - 1) * DEFAULT_PAGE_SIZE + 1;
  const lastRow = Math.min(firstRow + posts.length - 1, totalCount);
  const goToPage = (page: number) => {
    navigate({
      to: "/dashboard",
      search: (prev) => ({ ...prev, page: String(page) }),
    });
  };
  const [editingPost, setEditingPost] = useState<AdminPost | null>(null);

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border py-12 text-center">
        <p className="text-muted-foreground">No posts found</p>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "published":
        return (
          <Badge className="bg-green-500/10 text-green-600">Published</Badge>
        );
      case "draft":
        return <Badge variant="secondary">Draft</Badge>;
      case "archived":
        return <Badge variant="outline">Archived</Badge>;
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
              <TableHead>Post</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Stats</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => (
              <TableRow key={post.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage
                        alt={post.title}
                        src={post.cover_image || ""}
                      />
                      <AvatarFallback>{post.title[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <Link
                        className="font-medium hover:underline"
                        params={{ slug: post.slug }}
                        to="/blog/$slug"
                      >
                        {post.title}
                      </Link>
                      <p className="text-muted-foreground max-w-[200px] truncate text-sm">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={post.author.avatar_url || ""} />
                      <AvatarFallback>
                        {post.author.display_name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm">{post.author.display_name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    {getStatusBadge(post.status)}
                    {post.featured ? (
                      <Badge className="bg-yellow-500/10 text-yellow-600">
                        Featured
                      </Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-muted-foreground flex items-center gap-3 text-sm">
                    <span className="flex items-center gap-1">
                      <IconEye className="h-3.5 w-3.5" />
                      {post.view_count}
                    </span>
                    {post.read_time_minutes ? (
                      <span className="flex items-center gap-1">
                        <IconClock className="h-3.5 w-3.5" />
                        {post.read_time_minutes}m
                      </span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {post.tags.slice(0, 3).map((tag) => (
                      <Badge className="text-xs" key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                    {post.tags.length > 3 && (
                      <Badge className="text-xs" variant="outline">
                        +{post.tags.length - 3}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-muted-foreground text-sm">
                    {new Date(post.created_at).toLocaleDateString()}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <PostActions
                    onEdit={() => setEditingPost(post)}
                    post={post}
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
            ? "No posts"
            : `Showing ${firstRow}–${lastRow} of ${totalCount} posts`}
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

      {editingPost ? (
        <PostEditDialog
          onOpenChange={(open: boolean) => !open && setEditingPost(null)}
          open={!!editingPost}
          post={editingPost}
        />
      ) : null}
    </>
  );
}
