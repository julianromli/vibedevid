import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PostTagsSchema } from "@/lib/actions/admin/schemas";
import {
  createBlogPost,
  deleteBlogPost,
  getTags,
  incrementBlogPostViews as incrementBlogPostViewsAction,
  updateBlogPost,
} from "@/lib/actions/blog";

export const deleteBlogPostFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: { id } }) => deleteBlogPost(id));

const blogPostPayloadSchema = z.object({
  title: z.string().min(1),
  content: z.union([z.record(z.string(), z.unknown()), z.string()]),
  excerpt: z.string().optional(),
  cover_image: z.string().optional(),
  status: z.enum(["published", "draft"]).optional(),
  tags: PostTagsSchema.optional(),
});

export const createBlogPostFn = createServerFn({ method: "POST" })
  .validator(blogPostPayloadSchema)
  .handler(async ({ data }) => createBlogPost(data));

export const updateBlogPostFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1),
      data: blogPostPayloadSchema
        .extend({
          status: z.enum(["published", "draft", "archived"]).optional(),
        })
        .partial(),
    })
  )
  .handler(async ({ data: { id, data } }) => updateBlogPost(id, data));

export const getTagsFn = createServerFn({ method: "GET" })
  .validator(z.object({ query: z.string().optional().default("") }))
  .handler(async ({ data: { query } }) => getTags(query));

export const incrementBlogPostViewsFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      postId: z.string().uuid(),
      // The session id format is checked in recordView (lib/server/views.ts).
      sessionId: z.string().min(8).max(80),
    })
  )
  .handler(async ({ data }) =>
    incrementBlogPostViewsAction(data.postId, data.sessionId)
  );
