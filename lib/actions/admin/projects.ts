import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
} from "drizzle-orm";
import { ProjectUpdateSchema } from "@/lib/actions/admin/schemas";
import { requireAdmin } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { containsPattern } from "@/lib/db/like-pattern";
import { toProjectDto } from "@/lib/db/mappers";
import {
  categories,
  comments,
  likes,
  projects,
  users,
  views,
} from "@/lib/db/schema";
import { requireUser } from "@/lib/server/auth";

const DEFAULT_PAGE_SIZE = 20;

export interface AdminProject {
  author: {
    username: string;
    display_name: string;
    avatar_url: string | null;
  };
  author_id: string;
  category: string;
  comments_count: number;
  created_at: string;
  description: string | null;
  featured: boolean;
  id: number;
  image_url: string | null;
  likes_count: number;
  slug: string;
  tagline: string | null;
  tags: string[];
  title: string;
  updated_at: string;
  views_count: number;
  website_url: string | null;
}

export interface GetAllProjectsResult {
  error?: string;
  projects: AdminProject[];
  totalCount: number;
}

export interface ProjectFilters {
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  status?: "all" | "featured" | "regular";
}

async function checkAdminAccess() {
  const user = await requireUser();
  await requireAdmin(user.id);
  return user;
}

export async function getAllProjects(
  filters: ProjectFilters = {},
  page = 1,
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<GetAllProjectsResult> {
  try {
    await checkAdminAccess();

    const db = getDb();
    const conditions = [];

    if (filters.status === "featured") {
      conditions.push(eq(projects.featured, true));
    } else if (filters.status === "regular") {
      conditions.push(eq(projects.featured, false));
    }

    if (filters.category && filters.category !== "all") {
      conditions.push(eq(projects.category, filters.category));
    }

    if (filters.dateFrom) {
      conditions.push(gte(projects.createdAt, new Date(filters.dateFrom)));
    }

    if (filters.dateTo) {
      conditions.push(lte(projects.createdAt, new Date(filters.dateTo)));
    }

    if (filters.search) {
      const pattern = containsPattern(filters.search);
      conditions.push(
        or(ilike(projects.title, pattern), ilike(projects.description, pattern))
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * pageSize;

    const [totalResult, projectRows] = await Promise.all([
      db.select({ value: count() }).from(projects).where(whereClause),
      db
        .select({
          project: projects,
          authorUsername: users.username,
          authorDisplayName: users.displayName,
          authorAvatarUrl: users.avatarUrl,
        })
        .from(projects)
        .innerJoin(users, eq(projects.authorId, users.id))
        .where(whereClause)
        .orderBy(desc(projects.createdAt))
        .limit(pageSize)
        .offset(offset),
    ]);

    const projectIds = projectRows.map((row) => row.project.id);

    const emptyCounts: { projectId: number | null; total: number }[] = [];
    const [likeRows, viewRows, commentRows] = await Promise.all([
      projectIds.length > 0
        ? db
            .select({ projectId: likes.projectId, total: count() })
            .from(likes)
            .where(inArray(likes.projectId, projectIds))
            .groupBy(likes.projectId)
        : Promise.resolve(emptyCounts),
      projectIds.length > 0
        ? db
            .select({ projectId: views.projectId, total: count() })
            .from(views)
            .where(inArray(views.projectId, projectIds))
            .groupBy(views.projectId)
        : Promise.resolve(emptyCounts),
      projectIds.length > 0
        ? db
            .select({ projectId: comments.projectId, total: count() })
            .from(comments)
            .where(inArray(comments.projectId, projectIds))
            .groupBy(comments.projectId)
        : Promise.resolve(emptyCounts),
    ]);

    const likesCount: Record<number, number> = {};
    const viewsCount: Record<number, number> = {};
    const commentsCount: Record<number, number> = {};

    for (const row of likeRows) {
      if (row.projectId != null) {
        likesCount[row.projectId] = Number(row.total) || 0;
      }
    }
    for (const row of viewRows) {
      if (row.projectId != null) {
        viewsCount[row.projectId] = Number(row.total) || 0;
      }
    }
    for (const row of commentRows) {
      if (row.projectId != null) {
        commentsCount[row.projectId] = Number(row.total) || 0;
      }
    }

    const formattedProjects: AdminProject[] = projectRows.map((row) => {
      const mapped = toProjectDto(row.project);
      return {
        id: mapped.id,
        slug: mapped.slug,
        title: mapped.title,
        description: mapped.description,
        category: mapped.category,
        website_url: mapped.websiteUrl,
        image_url: mapped.imageUrl,
        tagline: mapped.tagline,
        tags: mapped.tags || [],
        featured: mapped.featured || false,
        author_id: mapped.authorId,
        author: {
          username: row.authorUsername || "unknown",
          display_name: row.authorDisplayName || "Unknown",
          avatar_url: row.authorAvatarUrl,
        },
        created_at: mapped.createdAt ?? "",
        updated_at: mapped.updatedAt ?? "",
        likes_count: likesCount[mapped.id] || 0,
        views_count: viewsCount[mapped.id] || 0,
        comments_count: commentsCount[mapped.id] || 0,
      };
    });

    return {
      projects: formattedProjects,
      totalCount: totalResult[0]?.value || 0,
    };
  } catch (error) {
    console.error("Get all projects error:", error);
    return {
      projects: [],
      totalCount: 0,
      error: error instanceof Error ? error.message : "Failed to load projects",
    };
  }
}

export async function adminUpdateProject(
  projectId: number,
  updates: Partial<AdminProject>
): Promise<{ success: boolean; error?: string }> {
  try {
    await checkAdminAccess();

    const parsed = ProjectUpdateSchema.safeParse({
      title: updates.title,
      description: updates.description,
      category: updates.category,
      website_url: updates.website_url,
      image_url: updates.image_url,
      tagline: updates.tagline,
      tags: updates.tags,
      featured: updates.featured,
    });
    if (!parsed.success) {
      return { success: false, error: "Invalid project update" };
    }
    const patch = parsed.data;

    const db = getDb();
    const updatedRows = await db
      .update(projects)
      .set({
        ...(patch.title !== undefined && { title: patch.title }),
        ...(patch.description !== undefined && {
          description: patch.description,
        }),
        ...(patch.category !== undefined && { category: patch.category }),
        ...(patch.website_url !== undefined && {
          websiteUrl: patch.website_url,
        }),
        ...(patch.image_url !== undefined && { imageUrl: patch.image_url }),
        ...(patch.tagline !== undefined && { tagline: patch.tagline }),
        ...(patch.tags !== undefined && { tags: patch.tags }),
        ...(patch.featured !== undefined && { featured: patch.featured }),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, projectId))
      .returning({ id: projects.id });

    if (!updatedRows.length) {
      return {
        success: false,
        error: "Project not found or no changes applied",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Admin update project error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to update project",
    };
  }
}

export async function adminDeleteProject(
  projectId: number
): Promise<{ success: boolean; error?: string }> {
  try {
    await checkAdminAccess();

    const db = getDb();

    const [existing] = await db
      .select({ imageKeys: projects.imageKeys })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    const deletedRows = await db
      .delete(projects)
      .where(eq(projects.id, projectId))
      .returning({ id: projects.id });

    if (!deletedRows.length) {
      return { success: false, error: "Project could not be deleted" };
    }

    if (existing?.imageKeys?.length) {
      try {
        const { deleteUploadthingFiles } = await import("@/lib/uploadthing");
        const { forgetProjectUpload } = await import(
          "@/lib/server/project-uploads"
        );
        await deleteUploadthingFiles(existing.imageKeys);
        await Promise.all(
          existing.imageKeys.map((key) => forgetProjectUpload(key))
        );
      } catch (cleanupError) {
        console.warn("Failed to delete admin project images:", cleanupError);
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Admin delete project error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to delete project",
    };
  }
}

export async function toggleProjectFeatured(
  projectId: number,
  featured: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    await checkAdminAccess();

    const db = getDb();
    const updatedRows = await db
      .update(projects)
      .set({ featured, updatedAt: new Date() })
      .where(eq(projects.id, projectId))
      .returning({ id: projects.id });

    if (!updatedRows.length) {
      return { success: false, error: "Project not found" };
    }

    return { success: true };
  } catch (error) {
    console.error("Toggle project featured error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to toggle featured status",
    };
  }
}

export async function getProjectCategories(): Promise<{
  categories: string[];
  error?: string;
}> {
  try {
    await checkAdminAccess();

    const db = getDb();
    const data = await db
      .select({ name: categories.name })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder));

    return { categories: data.map((c) => c.name) };
  } catch (error) {
    return {
      categories: [],
      error:
        error instanceof Error ? error.message : "Failed to load categories",
    };
  }
}
