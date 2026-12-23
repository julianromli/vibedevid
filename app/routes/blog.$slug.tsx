import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { BlogPostDataProps } from "@/app/blog/[slug]/blog-post-data";
import BlogPostData from "@/app/blog/[slug]/blog-post-data";
import { getComments } from "@/lib/actions/comments";
import { escapeHtml } from "@/lib/auth/html";
import { contentToHtml } from "@/lib/blog-utils";
import { metaT, publicPageHead } from "@/lib/seo/page-meta";
import { blogPostingSchema } from "@/lib/seo/schema-templates";
import { fetchPostDetailBySlug } from "@/lib/server/blog-public";

type BlogPostLoaderData = BlogPostDataProps & { slug: string };

const loadBlogPostData = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1) }))
  .handler(async ({ data: { slug } }): Promise<BlogPostLoaderData> => {
    const detail = await fetchPostDetailBySlug(slug);
    if (!detail) {
      throw notFound();
    }

    const { comments: initialComments } = await getComments(
      "post",
      detail.post.id
    );

    // Render the TipTap JSON to sanitized HTML here, once, so the browser
    // gets a string and never loads the serializer or DOMPurify.
    const { content, ...post } = detail.post;
    const contentHtml =
      typeof content === "object"
        ? contentToHtml(content as Record<string, unknown>)
        : `<p>${escapeHtml(content)}</p>`;

    return {
      post,
      contentHtml,
      viewCount: detail.viewCount,
      initialComments,
      slug,
    };
  });

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) =>
    loadBlogPostData({ data: { slug: params.slug } }),
  head: ({ loaderData, match }) => {
    const { locale } = match.context;
    const t = metaT(locale);
    const post = loaderData?.post;
    if (!post) {
      return {
        meta: [
          { title: t("postNotFound") },
          { name: "description", content: t("postNotFoundDescription") },
        ],
      };
    }

    const authorName = post.author?.display_name || "VibeDev ID";
    const postTagsList = post.tags
      .map((tag) => tag.post_tags?.name)
      .filter((name): name is string => Boolean(name));
    const description =
      post.excerpt || t("postDescription", { title: post.title });
    const page = publicPageHead({
      title: `${post.title} | VibeDev ID`,
      description,
      path: `/blog/${loaderData.slug}`,
      image: post.cover_image,
      type: "article",
      locale,
    });

    return {
      meta: [
        ...page.meta,
        ...(postTagsList.length > 0
          ? [{ name: "keywords", content: postTagsList.join(", ") }]
          : []),
        { name: "author", content: authorName },
        ...(post.published_at
          ? [{ property: "article:published_time", content: post.published_at }]
          : []),
      ],
      links: page.links,
    };
  },
  component: BlogPostRoute,
});

function BlogPostRoute() {
  const { post, contentHtml, viewCount, initialComments, slug } =
    Route.useLoaderData();

  const blogPosting = blogPostingSchema(post, slug);

  return (
    <>
      <script type="application/ld+json">{JSON.stringify(blogPosting)}</script>
      <BlogPostData
        contentHtml={contentHtml}
        initialComments={initialComments}
        post={post}
        viewCount={viewCount}
      />
    </>
  );
}
