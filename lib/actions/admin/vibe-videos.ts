import { asc, eq, sql } from "drizzle-orm";
import type {
  VibeVideoInput,
  VibeVideoUpdate,
} from "@/lib/actions/admin/schemas";
import { getDb } from "@/lib/db";
import { vibeVideos } from "@/lib/db/schema";
import { requireStaffUser } from "@/lib/server/auth";
import {
  invalidateCached,
  SHORT_TTL_CACHE_KEYS,
} from "@/lib/server/short-ttl-cache";
import { isPgUniqueViolation } from "@/lib/slug";

/** A homepage "vibe coding" video as the admin board shows it. */
export interface AdminVibeVideo {
  createdAt: string;
  description: string;
  id: string;
  position: number;
  publishedAt: string;
  thumbnail: string;
  title: string;
  updatedAt: string;
  videoId: string;
  viewCount: string;
}

type VideoResult =
  { success: true; video: AdminVibeVideo } | { success: false; error: string };

const DUPLICATE_VIDEO_ERROR = "Video dengan ID ini sudah ada dalam database";

function toAdminVibeVideo(
  video: typeof vibeVideos.$inferSelect
): AdminVibeVideo {
  return {
    id: video.id,
    title: video.title,
    description: video.description,
    thumbnail: video.thumbnail,
    videoId: video.videoId,
    publishedAt: video.publishedAt,
    viewCount: video.viewCount ?? "0",
    position: video.position,
    createdAt: video.createdAt.toISOString(),
    updatedAt: video.updatedAt.toISOString(),
  };
}

/**
 * Message safe to show in the dashboard. Auth failures are useful as-is;
 * anything else (Drizzle errors carry the SQL and its parameters) is logged
 * by the caller and replaced with a generic message.
 */
function toPublicError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.startsWith("Unauthorized")
    ? error.message
    : fallback;
}

export async function listVibeVideos(): Promise<{
  videos: AdminVibeVideo[];
  error?: string;
}> {
  try {
    await requireStaffUser();

    const rows = await getDb()
      .select()
      .from(vibeVideos)
      .orderBy(asc(vibeVideos.position));

    return { videos: rows.map(toAdminVibeVideo) };
  } catch (error) {
    console.error("List vibe videos error:", error);
    return {
      videos: [],
      error: toPublicError(error, "Failed to load videos"),
    };
  }
}

export async function createVibeVideo(
  input: VibeVideoInput
): Promise<VideoResult> {
  try {
    await requireStaffUser();

    const [video] = await getDb()
      .insert(vibeVideos)
      .values({
        ...input,
        viewCount: input.viewCount || "0",
        // Append after the current last video.
        position: sql`(select coalesce(max(${vibeVideos.position}), 0) + 1 from ${vibeVideos})`,
      })
      .returning();

    await invalidateCached(SHORT_TTL_CACHE_KEYS.vibeVideos);
    return { success: true, video: toAdminVibeVideo(video) };
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      return { success: false, error: DUPLICATE_VIDEO_ERROR };
    }
    console.error("Create vibe video error:", error);
    return {
      success: false,
      error: toPublicError(error, "Failed to add video"),
    };
  }
}

export async function updateVibeVideo(
  id: string,
  patch: VibeVideoUpdate
): Promise<VideoResult> {
  try {
    await requireStaffUser();

    const [video] = await getDb()
      .update(vibeVideos)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(vibeVideos.id, id))
      .returning();

    if (!video) {
      return { success: false, error: "Video tidak ditemukan" };
    }

    await invalidateCached(SHORT_TTL_CACHE_KEYS.vibeVideos);
    return { success: true, video: toAdminVibeVideo(video) };
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      return { success: false, error: DUPLICATE_VIDEO_ERROR };
    }
    console.error("Update vibe video error:", error);
    return {
      success: false,
      error: toPublicError(error, "Failed to update video"),
    };
  }
}

export async function deleteVibeVideo(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireStaffUser();

    const deleted = await getDb()
      .delete(vibeVideos)
      .where(eq(vibeVideos.id, id))
      .returning({ id: vibeVideos.id });

    if (!deleted.length) {
      return { success: false, error: "Video tidak ditemukan" };
    }

    await invalidateCached(SHORT_TTL_CACHE_KEYS.vibeVideos);
    return { success: true };
  } catch (error) {
    console.error("Delete vibe video error:", error);
    return {
      success: false,
      error: toPublicError(error, "Failed to delete video"),
    };
  }
}
