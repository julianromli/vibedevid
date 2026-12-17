import { getRequest } from "@tanstack/react-start/server";
import { and, count, desc, eq, ilike, like, sql } from "drizzle-orm";
import { USER_ROLE } from "@/lib/auth/permissions";
import { isBotUserAgent } from "@/lib/bot-user-agent";
import { getDb } from "@/lib/db";
import { containsPattern } from "@/lib/db/like-pattern";
import { toPostDto } from "@/lib/db/mappers";
import { blogPostTags, posts, postTags, users, views } from "@/lib/db/schema";
import { mutationBlockReason } from "@/lib/server/account-status";
import { getServerSession } from "@/lib/server/auth";
import { isPgUniqueViolation, slugifyTitle } from "@/lib/slug";
import { syncTagsForPost } from "@/lib/tags";

const SESSION_ID_PATTERN = /^[A-Za-z0-9-]{8,80}$/u;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

/** View count for a post, computed from its `views` rows. */
const postViewCountSql = sql<number>`(select count(*)::int from ${views} where ${views.postId} = ${posts.id})`;

function normalizeEditorContent(content: unknown): Record<string, unknown> {
  if (!content) {
    return { type: "doc", content: [] };
  }

  if (typeof content === "string") {
    try {
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return { type: "doc", content: [] };
    }
  }

  if (typeof content === "object") {
    return content as Record<string, unknown>;
  }

  return { type: "doc", content: [] };
}

export async function createBlogPost(data: {
  title: string;
  content: Record<string, unknown> | string;
  excerpt?: string;
  cover_image?: string;
  status?: "published" | "draft";
  tags?: string[];
}) {
  const session = await getServerSession();

  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }

  const blocked = await mutationBlockReason(session.user.id);
  if (blocked) {
    return { success: false, error: blocked };
  }

  if (!data.title || data.title.length < 5) {
    return { success: false, error: "Title must be at least 5 characters" };
  }

  const normalizedContent = normalizeEditorContent(data.content);

  const minLength = data.status === "draft" ? 10 : 100;
  const contentStr = JSON.stringify(normalizedContent);
  if (!normalizedContent || contentStr.length < minLength) {
    return { success: false, error: "Content is too short" };
  }

  const db = getDb();
  const baseSlug = slugifyTitle(data.title);
  const existing = await db
    .select({ slug: posts.slug })
    .from(posts)
    .where(like(posts.slug, `${baseSlug}%`));

  let slug = baseSlug;
  if (existing.some((p) => p.slug === slug)) {
    slug = `${baseSlug}-${Date.now().toString(36)}`;
  }

  const readTime = Math.ceil(contentStr.split(" ").length / 200);

  console.log(
    "[createBlogPost] Content to save:",
    JSON.stringify(normalizedContent, null, 2)
  );

  try {
    const post = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(posts)
        .values({
          title: data.title,
          slug,
          content: normalizedContent,
          excerpt: data.excerpt,
          coverImage: data.cover_image,
          authorId: session.user.id,
          readTimeMinutes: readTime,
          status: data.status || "published",
          publishedAt: data.status === "published" ? new Date() : null,
        })
        .returning({ id: posts.id, slug: posts.slug });

      if (created && data.tags && data.tags.length > 0) {
        await syncTagsForPost(tx, created.id, data.tags);
      }
      return created;
    });

    if (!post) {
      return { success: false, error: "Failed to create post" };
    }

    return { success: true, slug };
  } catch (error) {
    console.error("Create post error:", error);
    return { success: false, error: "Failed to create post" };
  }
}

export async function updateBlogPost(
  id: string,
  data: Partial<{
    title: string;
    content: Record<string, unknown> | string;
    excerpt: string;
    cover_image: string;
    status: "published" | "draft" | "archived";
    tags: string[];
  }>
) {
  const session = await getServerSession();

  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }

  const blocked = await mutationBlockReason(session.user.id);
  if (blocked) {
    return { success: false, error: blocked };
  }

  const db = getDb();
  const [post] = await db
    .select({
      authorId: posts.authorId,
      status: posts.status,
      slug: posts.slug,
      title: posts.title,
    })
    .from(posts)
    .where(eq(posts.id, id))
    .limit(1);

  if (!post) {
    return { success: false, error: "Post not found" };
  }

  if (post.authorId !== session.user.id) {
    return { success: false, error: "Not authorized" };
  }

  const { tags, ...updateDataRaw } = data;
  const updateData: {
    title?: string;
    slug?: string;
    content?: Record<string, unknown>;
    excerpt?: string;
    coverImage?: string;
    status?: string;
    readTimeMinutes?: number;
    publishedAt?: Date;
    updatedAt: Date;
  } = { updatedAt: new Date() };

  if (updateDataRaw.title) {
    updateData.title = updateDataRaw.title;

    // Only regenerate the slug when the title actually changed. Comparing
    // slugs instead would misfire for posts created with a unique suffix
    // (`foo-mtf56oe1` never equals `foo`), so every save of such a post
    // (the editor always sends the title) changed its URL and broke links.
    const newSlug = slugifyTitle(updateDataRaw.title);
    if (updateDataRaw.title.trim() !== post.title.trim()) {
      // Title changed → regenerate a unique slug (re-use the same
      // suffix strategy as createBlogPost to avoid collisions).
      const existing = await db
        .select({ slug: posts.slug })
        .from(posts)
        .where(like(posts.slug, `${newSlug}%`));
      if (existing.some((p: { slug: string }) => p.slug === newSlug)) {
        updateData.slug = `${newSlug}-${Date.now().toString(36)}`;
      } else {
        updateData.slug = newSlug;
      }
    }
  }

  if (data.excerpt !== undefined) {
    updateData.excerpt = data.excerpt;
  }

  if (data.cover_image !== undefined) {
    updateData.coverImage = data.cover_image;
  }

  if (data.status !== undefined) {
    updateData.status = data.status;
  }

  if (typeof data.content !== "undefined") {
    const normalizedContent = normalizeEditorContent(data.content);
    updateData.content = normalizedContent;
    updateData.readTimeMinutes = Math.ceil(
      JSON.stringify(normalizedContent).split(" ").length / 200
    );
  }

  if (data.status === "published" && post.status !== "published") {
    updateData.publishedAt = new Date();
  }

  try {
    await db.transaction(async (tx) => {
      await tx.update(posts).set(updateData).where(eq(posts.id, id));
      if (tags) {
        await syncTagsForPost(tx, id, tags);
      }
    });
  } catch (error) {
    console.error("Update post error:", error);
    return { success: false, error: "Failed to update post" };
  }

  const finalSlug = updateData.slug || post.slug;

  return { success: true, slug: finalSlug };
}

export async function getTags(query = "") {
  const db = getDb();

  const rows = query
    ? await db
        .select({ id: postTags.id, name: postTags.name, slug: postTags.slug })
        .from(postTags)
        .where(ilike(postTags.name, containsPattern(query)))
        .limit(20)
    : await db
        .select({ id: postTags.id, name: postTags.name, slug: postTags.slug })
        .from(postTags)
        .limit(20);

  return rows;
}

export async function getAuthorPosts(
  page = 1,
  status: "published" | "draft" | "archived" | "all" = "all"
) {
  const session = await getServerSession();

  if (!session?.user) {
    return { success: false, error: "Unauthorized", data: [], total: 0 };
  }

  const db = getDb();
  const pageSize = 10;
  const offset = (page - 1) * pageSize;

  const whereClause =
    status === "all"
      ? eq(posts.authorId, session.user.id)
      : and(eq(posts.authorId, session.user.id), eq(posts.status, status));

  const [{ value: totalPosts }] = await db
    .select({ value: count() })
    .from(posts)
    .where(whereClause);

  const data = await db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      status: posts.status,
      createdAt: posts.createdAt,
      publishedAt: posts.publishedAt,
      viewCount: postViewCountSql,
      excerpt: posts.excerpt,
      coverImage: posts.coverImage,
    })
    .from(posts)
    .where(whereClause)
    .orderBy(desc(posts.createdAt))
    .limit(pageSize)
    .offset(offset);

  return {
    success: true,
    data: data.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      status: row.status as "draft" | "published" | "archived",
      created_at: row.createdAt?.toISOString() ?? "",
      published_at: row.publishedAt?.toISOString() ?? null,
      view_count: Number(row.viewCount) || 0,
      excerpt: row.excerpt ?? undefined,
      cover_image: row.coverImage ?? undefined,
    })),
    total: totalPosts,
  };
}

export async function getPostForEdit(slug: string) {
  const session = await getServerSession();

  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }

  const db = getDb();
  const [postRow] = await db
    .select()
    .from(posts)
    .where(eq(posts.slug, slug))
    .limit(1);

  if (!postRow) {
    return { success: false, error: "Post not found" };
  }

  if (postRow.authorId !== session.user.id) {
    return { success: false, error: "Not authorized" };
  }

  const [tagRows, [viewRow]] = await Promise.all([
    db
      .select({ name: postTags.name })
      .from(blogPostTags)
      .innerJoin(postTags, eq(blogPostTags.tagId, postTags.id))
      .where(eq(blogPostTags.postId, postRow.id)),
    db
      .select({ value: count() })
      .from(views)
      .where(eq(views.postId, postRow.id)),
  ]);

  const post = toPostDto(postRow);
  const tags = tagRows.map((t) => t.name).filter(Boolean);

  return {
    success: true,
    data: {
      id: post.id,
      title: post.title,
      slug: post.slug,
      content: post.content as object,
      excerpt: post.excerpt,
      cover_image: post.coverImage,
      author_id: post.authorId,
      status: post.status,
      published_at: post.publishedAt,
      created_at: post.createdAt,
      updated_at: post.updatedAt,
      read_time_minutes: post.readTimeMinutes,
      view_count: viewRow?.value ?? 0,
      featured: post.featured,
      tags,
    },
  };
}

export async function deleteBlogPost(id: string) {
  const session = await getServerSession();

  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }

  const db = getDb();
  const [post] = await db
    .select({ authorId: posts.authorId })
    .from(posts)
    .where(eq(posts.id, id))
    .limit(1);

  if (!post) {
    return { success: false, error: "Post not found" };
  }

  const [profile] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  const isAuthor = post.authorId === session.user.id;
  const isAdmin = profile?.role === USER_ROLE.ADMIN;

  if (!(isAuthor || isAdmin)) {
    return { success: false, error: "Not authorized" };
  }

  try {
    await db.delete(posts).where(eq(posts.id, id));
  } catch (error) {
    console.error("Delete post error:", error);
    return { success: false, error: "Failed to delete post" };
  }

  return { success: true };
}

/**
 * Record one blog post view for this browser session and calendar day.
 * A repeat call for the same session hits the unique index and is ignored.
 */
export async function incrementBlogPostViews(
  postId: string,
  sessionId: string
): Promise<void> {
  const normalizedPostId = postId.trim();
  const normalizedSession = sessionId.trim();
  if (
    !(
      UUID_PATTERN.test(normalizedPostId) &&
      SESSION_ID_PATTERN.test(normalizedSession)
    )
  ) {
    return;
  }

  let userAgent: string | null = null;
  try {
    userAgent = getRequest().headers.get("user-agent");
  } catch {
    userAgent = null;
  }
  if (isBotUserAgent(userAgent)) {
    return;
  }

  const session = await getServerSession();
  const db = getDb();
  const viewDate = new Date().toISOString().slice(0, 10);

  try {
    await db
      .insert(views)
      .values({
        postId: normalizedPostId,
        userId: session?.user?.id ?? null,
        sessionId: normalizedSession,
        viewDate,
      })
      .onConflictDoNothing();
  } catch (error) {
    // A post id that does not exist fails the foreign key; a concurrent
    // duplicate may still surface as a unique violation.
    if (!isPgUniqueViolation(error)) {
      console.error("[Server] Increment blog views error:", error);
    }
  }
}
