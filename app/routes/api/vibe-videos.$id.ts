import { createFileRoute } from "@tanstack/react-router";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { vibeVideos } from "@/lib/db/schema";
import { requireAdminOrModeratorUser } from "@/lib/server/auth";
import {
  invalidateCached,
  SHORT_TTL_CACHE_KEYS,
} from "@/lib/server/short-ttl-cache";

function transformVideo(video: typeof vibeVideos.$inferSelect) {
  return {
    id: video.id,
    title: video.title,
    description: video.description,
    thumbnail: video.thumbnail,
    videoId: video.videoId,
    publishedAt: video.publishedAt,
    viewCount: video.viewCount,
    position: video.position,
    createdAt: video.createdAt.toISOString(),
    updatedAt: video.updatedAt.toISOString(),
  };
}

type VideoInsert = typeof vibeVideos.$inferInsert;

/** Untrusted JSON body for PUT; field values are passed through as-is. */
interface VideoUpdateBody {
  description?: VideoInsert["description"];
  position?: VideoInsert["position"];
  published_at?: VideoInsert["publishedAt"];
  thumbnail?: VideoInsert["thumbnail"];
  title?: VideoInsert["title"];
  video_id?: VideoInsert["videoId"];
  view_count?: VideoInsert["viewCount"];
}

function hasAnyUpdateField(body: VideoUpdateBody): boolean {
  return Boolean(
    body.title ||
      body.description ||
      body.thumbnail ||
      body.video_id ||
      body.published_at ||
      body.view_count ||
      body.position !== undefined
  );
}

function buildUpdateData(body: VideoUpdateBody): Partial<VideoInsert> {
  const updateData: Partial<VideoInsert> = { updatedAt: new Date() };
  const fields: [keyof VideoUpdateBody, keyof VideoInsert][] = [
    ["title", "title"],
    ["description", "description"],
    ["thumbnail", "thumbnail"],
    ["video_id", "videoId"],
    ["published_at", "publishedAt"],
    ["view_count", "viewCount"],
    ["position", "position"],
  ];
  for (const [bodyKey, columnKey] of fields) {
    if (body[bodyKey] !== undefined) {
      Object.assign(updateData, { [columnKey]: body[bodyKey] });
    }
  }
  return updateData;
}

export const Route = createFileRoute("/api/vibe-videos/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          await requireAdminOrModeratorUser();
          const { id } = params;

          if (!id) {
            return Response.json(
              { error: "Video ID diperlukan" },
              { status: 400 }
            );
          }

          const db = getDb();
          const [video] = await db
            .select()
            .from(vibeVideos)
            .where(eq(vibeVideos.id, id))
            .limit(1);

          if (!video) {
            return Response.json(
              { error: "Video tidak ditemukan" },
              { status: 404 }
            );
          }

          return Response.json({ video: transformVideo(video) });
        } catch (error) {
          if (
            error instanceof Error &&
            error.message.startsWith("Unauthorized")
          ) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
          }
          console.error("API Error:", error);
          return Response.json(
            { error: "Terjadi error saat mengambil data video cuy!" },
            { status: 500 }
          );
        }
      },

      PUT: async ({ request, params }) => {
        try {
          await requireAdminOrModeratorUser();
          const { id } = params;
          const body = (await request.json()) as VideoUpdateBody;

          if (!id) {
            return Response.json(
              { error: "Video ID diperlukan" },
              { status: 400 }
            );
          }

          if (!hasAnyUpdateField(body)) {
            return Response.json(
              { error: "Minimal satu field harus diisi untuk update!" },
              { status: 400 }
            );
          }

          const db = getDb();
          const updateData = buildUpdateData(body);

          const [updatedVideo] = await db
            .update(vibeVideos)
            .set(updateData)
            .where(eq(vibeVideos.id, id))
            .returning();

          if (!updatedVideo) {
            return Response.json(
              { error: "Video tidak ditemukan" },
              { status: 404 }
            );
          }

          await invalidateCached(SHORT_TTL_CACHE_KEYS.vibeVideos);

          return Response.json({
            message: "Video berhasil diupdate!",
            video: transformVideo(updatedVideo),
          });
        } catch (error) {
          if (error instanceof Error) {
            if (error.message.startsWith("Unauthorized")) {
              return Response.json({ error: "Unauthorized" }, { status: 401 });
            }
            if (
              error.message.includes("unique") ||
              error.message.includes("duplicate")
            ) {
              return Response.json(
                { error: "Video dengan ID ini sudah ada dalam database" },
                { status: 409 }
              );
            }
          }
          console.error("API Error:", error);
          return Response.json(
            { error: "Terjadi error saat mengupdate video cuy!" },
            { status: 500 }
          );
        }
      },

      DELETE: async ({ params }) => {
        try {
          await requireAdminOrModeratorUser();
          const { id } = params;

          if (!id) {
            return Response.json(
              { error: "Video ID diperlukan" },
              { status: 400 }
            );
          }

          const db = getDb();

          const [videoToDelete] = await db
            .select({ title: vibeVideos.title })
            .from(vibeVideos)
            .where(eq(vibeVideos.id, id))
            .limit(1);

          await db.delete(vibeVideos).where(eq(vibeVideos.id, id));
          await invalidateCached(SHORT_TTL_CACHE_KEYS.vibeVideos);

          return Response.json({
            message: `Video "${videoToDelete?.title || "Unknown"}" berhasil dihapus!`,
          });
        } catch (error) {
          if (
            error instanceof Error &&
            error.message.startsWith("Unauthorized")
          ) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
          }
          console.error("API Error:", error);
          return Response.json(
            { error: "Terjadi error saat menghapus video cuy!" },
            { status: 500 }
          );
        }
      },
    },
  },
});
