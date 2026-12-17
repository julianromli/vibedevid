import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import BlogPageClient from "@/app/blog/blog-page-client";
import { publicPageHead } from "@/lib/seo/page-meta";
import { getCurrentUser } from "@/lib/server/auth";
import { fetchPublishedPosts } from "@/lib/server/blog-public";
import type { User } from "@/types/homepage";

const loadBlogIndexData = createServerFn({ method: "GET" }).handler(
  async () => {
    const [currentUser, postsData] = await Promise.all([
      getCurrentUser(),
      fetchPublishedPosts(),
    ]);

    const userData: User | null = currentUser
      ? {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          avatar: currentUser.avatar,
          username: currentUser.username,
          role: currentUser.role ?? null,
        }
      : null;

    return {
      isLoggedIn: !!currentUser,
      user: userData,
      posts: postsData || [],
    };
  }
);

export const Route = createFileRoute("/blog/")({
  staleTime: 60_000,
  gcTime: 5 * 60_000,
  loader: async () => loadBlogIndexData(),
  head: () =>
    publicPageHead({
      title: "Blog | VibeDev ID",
      description:
        "Artikel, tutorial, dan cerita seputar vibe coding, AI, dan pengembangan software dari komunitas VibeDev ID.",
      path: "/blog",
    }),
  component: BlogIndexRoute,
});

function BlogIndexRoute() {
  const data = Route.useLoaderData();

  return (
    <BlogPageClient
      isLoggedIn={data.isLoggedIn}
      posts={data.posts}
      user={data.user}
    />
  );
}
