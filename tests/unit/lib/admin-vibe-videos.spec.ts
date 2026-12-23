import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import {
  VibeVideoInputSchema,
  VibeVideoUpdateSchema,
} from "@/lib/actions/admin/schemas";
import {
  createVibeVideo,
  deleteVibeVideo,
  listVibeVideos,
  updateVibeVideo,
} from "@/lib/actions/admin/vibe-videos";
import { requireStaffUser } from "@/lib/server/auth";
import { invalidateCached } from "@/lib/server/short-ttl-cache";

const VIDEO_ID = "6a1f0d3e-2b4c-4d5e-8f90-1a2b3c4d5e6f";

const row = {
  id: VIDEO_ID,
  title: "Vibe coding 101",
  description: "Belajar vibe coding",
  thumbnail: "https://i.ytimg.com/vi/abc123/hqdefault.jpg",
  videoId: "abc123",
  publishedAt: "2026-01-15",
  viewCount: "42",
  position: 3,
  createdAt: new Date("2026-01-16T00:00:00Z"),
  updatedAt: new Date("2026-01-17T00:00:00Z"),
};

const h = vi.hoisted(() => {
  const state = {
    /** Rows `.returning()` / select resolve to; an Error rejects instead. */
    result: [] as unknown[] | Error,
    inserted: [] as Record<string, unknown>[],
    updated: [] as Record<string, unknown>[],
  };
  const resolve = () =>
    state.result instanceof Error
      ? Promise.reject(state.result)
      : Promise.resolve(state.result);
  const chain = {
    from: () => chain,
    orderBy: resolve,
    where: () => chain,
    returning: resolve,
  };
  return {
    state,
    db: {
      select: () => chain,
      insert: () => ({
        values: (values: Record<string, unknown>) => {
          state.inserted.push(values);
          return chain;
        },
      }),
      update: () => ({
        set: (values: Record<string, unknown>) => {
          state.updated.push(values);
          return chain;
        },
      }),
      delete: () => chain,
    },
  };
});

vi.mock("@/lib/db", () => ({ getDb: () => h.db }));

vi.mock("@/lib/server/auth", () => ({
  requireStaffUser: vi.fn(async () => ({ id: "admin-1" })),
}));

vi.mock("@/lib/server/short-ttl-cache", () => ({
  SHORT_TTL_CACHE_KEYS: { vibeVideos: "vibe-videos:home" },
  invalidateCached: vi.fn(async () => undefined),
}));

const input = {
  title: row.title,
  description: row.description,
  thumbnail: row.thumbnail,
  videoId: row.videoId,
  publishedAt: row.publishedAt,
  viewCount: row.viewCount,
};

beforeEach(() => {
  h.state.result = [row];
  h.state.inserted = [];
  h.state.updated = [];
  vi.mocked(requireStaffUser).mockClear();
  vi.mocked(invalidateCached).mockClear();
});

describe("vibe video schemas", () => {
  it("accepts YouTube details and rejects an empty update", () => {
    expect(VibeVideoInputSchema.safeParse(input).success).toBe(true);
    expect(
      VibeVideoInputSchema.safeParse({ ...input, thumbnail: "nope" }).success
    ).toBe(false);
    expect(VibeVideoUpdateSchema.safeParse({}).success).toBe(false);
    expect(VibeVideoUpdateSchema.safeParse({ title: "New" }).success).toBe(
      true
    );
  });

  it("rejects a publish date Postgres can't read", () => {
    expect(
      VibeVideoInputSchema.safeParse({
        ...input,
        publishedAt: "Date not available",
      }).success
    ).toBe(false);
    expect(
      VibeVideoInputSchema.safeParse({
        ...input,
        publishedAt: "2026-01-15T08:00:00Z",
      }).success
    ).toBe(true);
  });
});

describe("listVibeVideos", () => {
  it("returns videos with ISO timestamps", async () => {
    const result = await listVibeVideos();

    expect(requireStaffUser).toHaveBeenCalled();
    expect(result.videos).toEqual([
      {
        ...row,
        createdAt: "2026-01-16T00:00:00.000Z",
        updatedAt: "2026-01-17T00:00:00.000Z",
      },
    ]);
  });

  it("reports a failed guard instead of throwing", async () => {
    vi.mocked(requireStaffUser).mockRejectedValueOnce(
      new Error("Unauthorized")
    );

    expect(await listVibeVideos()).toEqual({
      videos: [],
      error: "Unauthorized",
    });
  });
});

describe("createVibeVideo", () => {
  it("inserts at the next position and clears the homepage cache", async () => {
    const result = await createVibeVideo(input);

    expect(result.success).toBe(true);
    expect(h.state.inserted[0]).toMatchObject({ videoId: "abc123" });
    // Position is computed in SQL, not read first.
    expect(h.state.inserted[0]?.position).not.toBeTypeOf("number");
    expect(invalidateCached).toHaveBeenCalledWith("vibe-videos:home");
  });

  it("maps a duplicate YouTube id (wrapped pg error) to a clear message", async () => {
    h.state.result = Object.assign(new Error("Failed query"), {
      cause: { code: "23505" },
    });

    expect(await createVibeVideo(input)).toEqual({
      success: false,
      error: "Video dengan ID ini sudah ada dalam database",
    });
    expect(invalidateCached).not.toHaveBeenCalled();
  });

  it("never shows a database error (SQL and params) to the dashboard", async () => {
    h.state.result = new Error(
      'Failed query: insert into "vibe_videos" ... params: secret'
    );

    expect(await createVibeVideo(input)).toEqual({
      success: false,
      error: "Failed to add video",
    });
  });

  it("does not write when the caller is not staff", async () => {
    vi.mocked(requireStaffUser).mockRejectedValueOnce(
      new Error("Unauthorized")
    );

    const result = await createVibeVideo(input);

    expect(result.success).toBe(false);
    expect(h.state.inserted).toHaveLength(0);
  });
});

describe("updateVibeVideo", () => {
  it("returns the updated video", async () => {
    const result = await updateVibeVideo(VIDEO_ID, { title: "New" });

    expect(result.success && result.video.id).toBe(VIDEO_ID);
    expect(h.state.updated[0]).toMatchObject({ title: "New" });
  });

  it("reports a missing video", async () => {
    h.state.result = [];

    expect(await updateVibeVideo(VIDEO_ID, { title: "New" })).toEqual({
      success: false,
      error: "Video tidak ditemukan",
    });
  });
});

describe("deleteVibeVideo", () => {
  it("deletes and clears the homepage cache", async () => {
    expect(await deleteVibeVideo(VIDEO_ID)).toEqual({ success: true });
    expect(invalidateCached).toHaveBeenCalled();
  });

  it("reports a missing video", async () => {
    h.state.result = [];

    expect(await deleteVibeVideo(VIDEO_ID)).toEqual({
      success: false,
      error: "Video tidak ditemukan",
    });
  });
});
