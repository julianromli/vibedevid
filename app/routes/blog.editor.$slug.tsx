import { createFileRoute, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import BlogEditorClient from "@/app/blog/editor/blog-editor-client";
import { getPostForEdit } from "@/lib/actions/blog";
import { NOINDEX_META } from "@/lib/seo/site-url";

// Auth gate lives in the parent layout, blog.editor.tsx.
export const Route = createFileRoute("/blog/editor/$slug")({
  loader: async ({ params }) =>
    loadBlogEditorEditData({ data: { slug: params.slug } }),
  head: () => ({
    meta: [{ title: "Edit Post | VibeDev ID" }, NOINDEX_META],
  }),
  component: BlogEditorEditRoute,
});

const loadBlogEditorEditData = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1) }))
  .handler(async ({ data: { slug } }) => {
    // getPostForEdit checks the session and that the caller wrote the post.
    const postResult = await getPostForEdit(slug);
    if (!(postResult.success && postResult.data)) {
      throw redirect({ to: "/dashboard/posts" });
    }
    return { initialData: postResult.data };
  });

function BlogEditorEditRoute() {
  const { initialData } = Route.useLoaderData();

  return <BlogEditorClient initialData={initialData} mode="edit" />;
}
