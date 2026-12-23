import type { SQL } from "drizzle-orm";
import {
  and,
  count,
  countDistinct,
  desc,
  eq,
  inArray,
  lt,
  or,
  sql,
} from "drizzle-orm";
import { getCategories, getCategoryDisplayName } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { toProjectDto } from "@/lib/db/mappers";
import { likes, projects, users, views } from "@/lib/db/schema";
import type { ProjectPageCursor } from "@/lib/project-page-cursor";
import {
  decodeProjectCursor,
  encodeProjectCursor,
  PROJECT_PAGE_SIZE,
  trendingScore,
} from "@/lib/project-page-cursor";

export interface ProjectCardAuthor {
  avatar: string;
  name: string;
  role: number | null;
  username: string;
}

export interface ProjectCard {
  author: ProjectCardAuthor;
  category: string;
  createdAt: string;
  description?: string;
  id: number | string;
  image: string | null;
  likes: number;
  slug: string;
  title: string;
  url?: string;
  views: number;
}

export interface ProjectDetail {
  author: ProjectCardAuthor & { bio: string; location: string };
  category: string;
  categoryRaw: string;
  createdAt: string;
  description: string;
  faviconUrl: string;
  fullDescription: string;
  id: number | string;
  image: string | null;
  imageUrls: string[];
  likes: number;
  slug: string;
  tagline: string;
  tags: string[];
  title: string;
  todayViews: number;
  uniqueViews: number;
  url: string | null;
  views: number;
}

/**
 * Project read for public display: detail (project + like/view counts) and
 * list (filtered/sorted cards). Server-only; callers are route loaders and
 * the `.functions` server-function wrappers.
 *
 * Contract (same as the other `lib/server/*-public` modules):
 *   - absent/missing resource -> `null` / `[]`
 *   - database failure -> THROWS (routes surface 500s; they only render
 *     "not found" for a genuine absence)
 */

/**
 * The detail read plus server-only fields. `authorId` and `imageKeys` are for
 * the ownership check in the route loader and must not be sent to the client
 * as-is: a screenshot key is enough to ask UploadThing to delete the file.
 */
export interface ProjectDetailRead {
  authorId: string;
  imageKeys: string[];
  /** Whether `viewerId` has liked the project (false without a viewer). */
  isLiked: boolean;
  project: ProjectDetail;
}

export async function getProjectBySlug(
  slug: string,
  viewerId?: string | null
): Promise<ProjectDetailRead | null> {
  if (!slug || slug.trim() === "") {
    return null;
  }

  const db = getDb();
  const [row] = await db
    .select({
      project: projects,
      authorUsername: users.username,
      authorDisplayName: users.displayName,
      authorAvatarUrl: users.avatarUrl,
      authorRole: users.role,
      authorBio: users.bio,
      authorLocation: users.location,
      likeCount: likeCountSql,
      isLiked: viewerId
        ? sql<boolean>`exists(select 1 from ${likes} where ${likes.projectId} = ${projects.id} and ${likes.userId} = ${viewerId})`
        : sql<boolean>`false`,
    })
    .from(projects)
    .innerJoin(users, eq(projects.authorId, users.id))
    .where(eq(projects.slug, slug.trim()))
    .limit(1);

  if (!row) {
    return null;
  }

  const mapped = toProjectDto(row.project);
  const [today] = new Date().toISOString().split("T");

  const [[viewStats], categoryDisplayName] = await Promise.all([
    db
      .select({
        total: count(),
        unique: countDistinct(views.sessionId),
        today:
          sql<number>`count(*) filter (where ${views.viewDate} = ${today})`.mapWith(
            Number
          ),
      })
      .from(views)
      .where(eq(views.projectId, mapped.id)),
    getCategoryDisplayName(mapped.category),
  ]);

  const project: ProjectDetail = {
    id: mapped.id,
    slug: mapped.slug,
    title: mapped.title,
    description: mapped.description ?? "",
    fullDescription: mapped.description ?? "",
    image: getPrimaryProjectImage(mapped),
    imageUrls: projectImageUrls(mapped),
    author: {
      name: row.authorDisplayName,
      username: row.authorUsername,
      role: row.authorRole ?? null,
      avatar: row.authorAvatarUrl || "/placeholder.svg",
      bio: row.authorBio || "Community member",
      location: row.authorLocation || "Unknown location",
    },
    url: mapped.websiteUrl,
    category: categoryDisplayName,
    categoryRaw: mapped.category,
    tagline: mapped.tagline || "",
    faviconUrl: mapped.faviconUrl || "/default-favicon.svg",
    tags: mapped.tags,
    likes: Number(row.likeCount) || 0,
    views: viewStats?.total ?? 0,
    uniqueViews: viewStats?.unique ?? 0,
    todayViews: viewStats?.today ?? 0,
    createdAt: mapped.createdAt ?? "",
  };

  return {
    project,
    authorId: row.project.authorId,
    imageKeys: row.project.imageKeys ?? [],
    isLiked: Boolean(row.isLiked),
  };
}

function projectImageUrls(project: {
  imageUrl: string | null;
  imageUrls: string[] | null;
}): string[] {
  if (project.imageUrls?.length) {
    return project.imageUrls;
  }
  return project.imageUrl ? [project.imageUrl] : [];
}

const getPrimaryProjectImage = (project: {
  imageUrl?: string | null;
  imageUrls?: string[] | null;
}): string | null => {
  const firstImageUrl = Array.isArray(project.imageUrls)
    ? project.imageUrls.find((url) => typeof url === "string" && url)
    : null;

  return project.imageUrl || firstImageUrl || null;
};

// Like and view totals are counted in the page SELECT, not once per card.
const likeCountSql = sql<number>`(select count(*)::int from ${likes} where ${likes.projectId} = ${projects.id})`;

// Same total as the project detail page. `idx_views_project_id` serves this lookup. The unique index
// `views_project_session_day_uidx` is partial (session_id is not null), so a full
// row count cannot use it without dropping older rows that have no session.
const viewCountSql = sql<number>`(select count(*)::int from ${views} where ${views.projectId} = ${projects.id})`;

const trendingScoreSql = sql<number>`(
  (select count(*)::int from ${likes} where ${likes.projectId} = ${projects.id})::float
  / greatest(1, extract(epoch from (now() - ${projects.createdAt})) / 86400.0)
)`;

function projectOrder(sortBy: "trending" | "top" | "newest") {
  if (sortBy === "top") {
    return [desc(likeCountSql), desc(projects.createdAt), desc(projects.id)];
  }
  if (sortBy === "trending") {
    return [desc(trendingScoreSql), desc(projects.id)];
  }
  return [desc(projects.createdAt), desc(projects.id)];
}

function projectCursorCondition(
  sortBy: "trending" | "top" | "newest",
  cursor: ProjectPageCursor
): SQL {
  const createdAt = new Date(cursor.createdAt);
  if (sortBy === "top") {
    return or(
      sql`${likeCountSql} < ${cursor.likes}`,
      and(
        sql`${likeCountSql} = ${cursor.likes}`,
        lt(projects.createdAt, createdAt)
      ),
      and(
        sql`${likeCountSql} = ${cursor.likes}`,
        eq(projects.createdAt, createdAt),
        lt(projects.id, cursor.id)
      )
    ) as SQL;
  }
  if (sortBy === "trending") {
    return or(
      sql`${trendingScoreSql} < ${cursor.score}`,
      and(
        sql`${trendingScoreSql} = ${cursor.score}`,
        lt(projects.id, cursor.id)
      )
    ) as SQL;
  }
  return or(
    lt(projects.createdAt, createdAt),
    and(eq(projects.createdAt, createdAt), lt(projects.id, cursor.id))
  ) as SQL;
}

export interface ProjectPage {
  nextCursor: string | null;
  projects: ProjectCard[];
}

export async function fetchProjectPage(options: {
  sortBy?: "trending" | "top" | "newest";
  category?: string;
  authorUsername?: string;
  limit?: number;
  cursor?: string | null;
}): Promise<ProjectPage> {
  const sortBy = options.sortBy ?? "newest";
  const limit = options.limit ?? PROJECT_PAGE_SIZE;
  const cursor = decodeProjectCursor(options.cursor);
  const categories = await getCategories();

  const categoryMap = new Map<string, string>();
  for (const cat of categories) {
    categoryMap.set(cat.name, cat.display_name);
  }

  const db = getDb();
  const { category } = options;

  let categoryCondition: SQL | undefined;
  if (category && category !== "all") {
    const matchedCategory = categories.find(
      (cat) => cat.name === category || cat.display_name === category
    );
    const candidateValues = Array.from(
      new Set(
        [category, matchedCategory?.name, matchedCategory?.display_name].filter(
          (value): value is string => Boolean(value)
        )
      )
    );

    categoryCondition =
      candidateValues.length > 1
        ? inArray(projects.category, candidateValues)
        : eq(projects.category, category);
  }

  const authorCondition = options.authorUsername
    ? eq(users.username, options.authorUsername)
    : undefined;
  const filters = [
    categoryCondition,
    authorCondition,
    cursor ? projectCursorCondition(sortBy, cursor) : undefined,
  ].filter((filter): filter is SQL => Boolean(filter));

  const projectRows = await db
    .select({
      id: projects.id,
      slug: projects.slug,
      title: projects.title,
      description: projects.description,
      category: projects.category,
      websiteUrl: projects.websiteUrl,
      imageUrl: projects.imageUrl,
      imageUrls: projects.imageUrls,
      tags: projects.tags,
      createdAt: projects.createdAt,
      authorUsername: users.username,
      authorDisplayName: users.displayName,
      authorAvatarUrl: users.avatarUrl,
      authorRole: users.role,
      likeCount: likeCountSql,
      viewCount: viewCountSql,
    })
    .from(projects)
    .innerJoin(users, eq(projects.authorId, users.id))
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(...projectOrder(sortBy))
    .limit(limit);

  if (!projectRows.length) {
    return { projects: [], nextCursor: null };
  }

  const formattedProjects: ProjectCard[] = projectRows.map((row) => {
    const categoryDisplayName = categoryMap.get(row.category) || row.category;
    const createdAt =
      row.createdAt instanceof Date ? row.createdAt.toISOString() : "";

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description ?? undefined,
      image: getPrimaryProjectImage(row),
      author: {
        name: row.authorDisplayName || "Unknown",
        username: row.authorUsername || "unknown",
        role: row.authorRole ?? null,
        avatar: row.authorAvatarUrl || "/vibedev-guest-avatar.png",
      },
      url: row.websiteUrl || undefined,
      category: categoryDisplayName,
      likes: Number(row.likeCount) || 0,
      views: Number(row.viewCount) || 0,
      createdAt,
    };
  });

  const last = formattedProjects.at(-1);
  const nextCursor =
    formattedProjects.length === limit && last
      ? encodeProjectCursor({
          id: Number(last.id),
          createdAt: last.createdAt,
          likes: last.likes,
          score: trendingScore(last.likes, last.createdAt),
        })
      : null;

  return { projects: formattedProjects, nextCursor };
}
