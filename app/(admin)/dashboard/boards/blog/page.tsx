import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { getAllPosts, getAllTags } from "@/lib/actions/admin/posts";
import { PostFilters } from "./components/post-filters";
import { PostsTable } from "./components/posts-table";
import { TagsManager } from "./components/tags-manager";

type PostsResult = Awaited<ReturnType<typeof getAllPosts>>;
type TagsResult = Awaited<ReturnType<typeof getAllTags>>;

export interface BlogBoardProps {
  error?: PostsResult["error"];
  page: number;
  posts: PostsResult["posts"];
  tags: TagsResult["tags"];
  totalCount: PostsResult["totalCount"];
}

export default function BlogPage({
  posts,
  totalCount,
  error,
  tags,
  page,
}: BlogBoardProps) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="text-destructive">Failed to load posts</div>
        <div className="text-muted-foreground mt-1 text-sm">{error}</div>
      </div>
    );
  }

  return (
    <Tabs className="space-y-4" defaultValue="posts">
      <TabsList>
        <TabsTrigger value="posts">Posts</TabsTrigger>
        <TabsTrigger value="tags">Tags</TabsTrigger>
      </TabsList>

      <TabsContent className="space-y-4" value="posts">
        <PostFilters />
        <PostsTable currentPage={page} posts={posts} totalCount={totalCount} />
      </TabsContent>

      <TabsContent value="tags">
        <TagsManager tags={tags || []} />
      </TabsContent>
    </Tabs>
  );
}
