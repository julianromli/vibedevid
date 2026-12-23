import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import {
  fetchProjectPage,
  getProjectBySlug,
} from "@/lib/server/project-public";
import { defined } from "@/tests/unit/helpers/defined";
import { makeFakeDb } from "@/tests/unit/lib/fake-db";

const COUNT_STAR_INT_RE = /count\(\*\)::int/iu;

/**
 * Shape-regression tests for the Project read module.
 *
 * No database connection: `@/lib/db` and `@/lib/categories` are mocked at
 * the module seam. The tests lock the
 * *interface contract* the route loaders and presentational components
 * depend on — success shapes, absence (`null`/`[]`), and the rule that
 * database failures THROW rather than degrade into bogus empty reads.
 */

const UUID = "0f47d16c-3c2a-4e8e-b9b2-7e8d1f9a11aa";

function sqlText(value: unknown): string {
  const chunks =
    (value as { queryChunks?: unknown[] } | null)?.queryChunks ?? [];
  return chunks
    .map((chunk) => {
      if (!chunk || typeof chunk !== "object") {
        return "";
      }
      if (
        "value" in chunk &&
        Array.isArray((chunk as { value: unknown }).value)
      ) {
        const parts = (chunk as { value: unknown[] }).value;
        return parts.every((part) => typeof part === "string")
          ? parts.join("")
          : "";
      }
      if ("queryChunks" in chunk) {
        return sqlText(chunk);
      }
      return "";
    })
    .join("");
}

// A `ProjectRow` as produced by the projects table (camelCase Drizzle keys).
const projectRow = {
  id: 7,
  slug: "pijar-mahir",
  title: "Pijar Mahir",
  description: "A learning platform",
  category: "education",
  websiteUrl: null,
  imageUrl: null,
  imageUrls: ["https://img.example.com/1.png", "https://img.example.com/2.png"],
  imageKeys: ["key-1", "key-2"],
  tags: ["edtech"],
  tagline: null,
  faviconUrl: null,
  authorId: UUID,
  featured: false,
  createdAt: new Date("2026-08-01T00:00:00Z"),
  updatedAt: new Date("2026-08-01T00:00:00Z"),
};

const h = vi.hoisted(() => {
  const state: {
    viewStats: unknown[];
    selectRows: unknown[];
    failKeys: string[];
    selections: Array<Record<string, unknown> | undefined>;
  } = {
    viewStats: [],
    selectRows: [],
    failKeys: [],
    selections: [],
  };

  const getDbCalls = { count: 0 };

  function resolveRows(
    selection: Record<string, unknown> | undefined
  ): unknown[] {
    state.selections.push(selection);
    const keys = Object.keys(selection ?? {});
    if (state.failKeys.some((key) => keys.includes(key))) {
      throw new Error("mocked db failure");
    }
    if (keys.includes("unique")) {
      return state.viewStats;
    }
    return state.selectRows;
  }

  return {
    state,
    resolveRows,
    getDbCalls,
    createMockDb: () => makeFakeDb(resolveRows),
  };
});

vi.mock("@/lib/db", () => ({
  getDb: () => {
    h.getDbCalls.count += 1;
    return h.createMockDb();
  },
}));

vi.mock("@/lib/categories", () => ({
  getCategories: vi.fn(async () => [
    {
      id: "cat-1",
      name: "education",
      display_name: "Education",
      sort_order: 1,
      is_active: true,
    },
  ]),
  getCategoryDisplayName: vi.fn(async (name: string) =>
    name === "education" ? "Education" : name
  ),
}));

beforeEach(() => {
  h.state.viewStats = [];
  h.state.selectRows = [];
  h.state.failKeys = [];
  h.state.selections = [];
  h.getDbCalls.count = 0;
});

describe("getProjectBySlug — detail read", () => {
  it("returns the project shape the detail page consumes", async () => {
    h.state.selectRows = [
      {
        project: projectRow,
        authorUsername: "jane",
        authorDisplayName: "Jane Doe",
        authorAvatarUrl: null,
        authorRole: 2,
        authorBio: "Bio",
        authorLocation: "Jakarta",
        likeCount: 12,
        isLiked: false,
      },
    ];
    h.state.viewStats = [{ total: 345, unique: 200, today: 3 }];

    const read = defined(await getProjectBySlug("pijar-mahir"), "read");
    const found = read.project;
    expect(found.id).toBe(7);
    expect(found.slug).toBe("pijar-mahir");
    expect(found.author).toEqual({
      name: "Jane Doe",
      username: "jane",
      role: 2,
      avatar: "/placeholder.svg",
      bio: "Bio",
      location: "Jakarta",
    });
    expect(found.category).toBe("Education"); // display name resolved
    expect(found.categoryRaw).toBe("education");
    expect(found.image).toBe("https://img.example.com/1.png");
    expect(found.likes).toBe(12);
    expect(found.views).toBe(345);
    expect(found.uniqueViews).toBe(200);
    expect(found.todayViews).toBe(3);
    expect(found.imageUrls).toEqual([
      "https://img.example.com/1.png",
      "https://img.example.com/2.png",
    ]);
    // Screenshot keys and the author id stay beside the public detail, for
    // the loader's ownership check only.
    expect(found).not.toHaveProperty("imageKeys");
    expect(found).not.toHaveProperty("authorId");
    expect(read.imageKeys).toEqual(["key-1", "key-2"]);
    expect(read.authorId).toBe(UUID);
    expect(read.isLiked).toBe(false);
    expect(found.tags).toEqual(["edtech"]);
    expect(found.createdAt).toBe("2026-08-01T00:00:00.000Z");
    // One project read plus one views read (all three view counts at once).
    expect(h.state.selections).toHaveLength(2);
  });

  it("reports whether the viewer liked the project", async () => {
    h.state.selectRows = [
      {
        project: projectRow,
        authorUsername: "jane",
        authorDisplayName: "Jane Doe",
        authorAvatarUrl: null,
        authorRole: null,
        authorBio: null,
        authorLocation: null,
        likeCount: 1,
        isLiked: true,
      },
    ];
    h.state.viewStats = [{ total: 0, unique: 0, today: 0 }];

    const read = defined(await getProjectBySlug("pijar-mahir", UUID), "read");

    expect(read.isLiked).toBe(true);
    expect(read.project.likes).toBe(1);
  });

  it("returns null for an empty slug without touching the database", async () => {
    await expect(getProjectBySlug("   ")).resolves.toBeNull();
    expect(h.getDbCalls.count).toBe(0);
  });

  it("returns null when no project matches the slug", async () => {
    h.state.selectRows = [];

    await expect(getProjectBySlug("missing")).resolves.toBeNull();
  });

  it("throws when the database rejects", async () => {
    h.state.failKeys = ["project"];

    await expect(getProjectBySlug("pijar-mahir")).rejects.toThrow(
      "mocked db failure"
    );
  });
});

describe("fetchProjectPage — list read", () => {
  const otherProject = {
    ...projectRow,
    id: 8,
    slug: "other-project",
    title: "Other",
    category: "education",
    imageUrls: null,
    tags: [],
    createdAt: new Date("2026-07-01T00:00:00Z"),
  };

  function listRow(
    project: {
      id: number;
      slug: string;
      title: string;
      description: string | null;
      category: string;
      websiteUrl: string | null;
      imageUrl: string | null;
      imageUrls: string[] | null;
      tags: string[];
      createdAt: Date;
    },
    author: {
      authorUsername: string;
      authorDisplayName: string;
      authorAvatarUrl: string | null;
      authorRole: number | null;
    },
    viewCount = 0,
    likeCount = 0
  ) {
    return {
      id: project.id,
      slug: project.slug,
      title: project.title,
      description: project.description,
      category: project.category,
      websiteUrl: project.websiteUrl,
      imageUrl: project.imageUrl,
      imageUrls: project.imageUrls,
      tags: project.tags,
      createdAt: project.createdAt,
      viewCount,
      likeCount,
      ...author,
    };
  }

  it("returns the list-card shape with display-name categories", async () => {
    h.state.selectRows = [
      listRow(
        projectRow,
        {
          authorUsername: "jane",
          authorDisplayName: "Jane Doe",
          authorAvatarUrl: null,
          authorRole: 2,
        },
        11
      ),
      listRow(
        otherProject,
        {
          authorUsername: "bob",
          authorDisplayName: "Bob",
          authorAvatarUrl: "/bob.png",
          authorRole: null,
        },
        4,
        2
      ),
    ];

    const { projects } = await fetchProjectPage({
      sortBy: "newest",
      category: "education",
      limit: 20,
    });

    expect(projects).toHaveLength(2);
    // Newest first: "pijar-mahir" is newer (Aug 1) than "other-project" (Jul 1).
    expect(projects[0].slug).toBe("pijar-mahir");
    expect(projects[0].createdAt).toBe("2026-08-01T00:00:00.000Z");
    expect(projects[0].views).toBe(11);

    const pageSelect = h.state.selections.find(
      (selection) =>
        selection && "slug" in selection && "viewCount" in selection
    );
    const viewCount = pageSelect?.viewCount as
      | { usedTables?: string[] }
      | undefined;
    expect(viewCount).toBeTruthy();
    expect(sqlText(viewCount)).toMatch(COUNT_STAR_INT_RE);
    expect(viewCount?.usedTables).toContain("views");
    expect(sqlText(pageSelect?.likeCount)).toMatch(COUNT_STAR_INT_RE);
    // Like and view totals are part of the one page query.
    expect(h.getDbCalls.count).toBe(1);

    const [, card] = projects;
    expect(card.category).toBe("Education");
    expect(card.likes).toBe(2);
    expect(card.views).toBe(4);
    expect(card.image).toBeNull(); // imageUrls null + imageUrl null → primary image null
    expect(card.author).toEqual({
      name: "Bob",
      username: "bob",
      role: null,
      avatar: "/bob.png",
    });
  });

  it("returns like counts for the top sort (SQL applies the order)", async () => {
    h.state.selectRows = [
      listRow(
        projectRow,
        {
          authorUsername: "jane",
          authorDisplayName: "Jane Doe",
          authorAvatarUrl: null,
          authorRole: 2,
        },
        0,
        1
      ),
      listRow(otherProject, {
        authorUsername: "bob",
        authorDisplayName: "Bob",
        authorAvatarUrl: null,
        authorRole: 2,
      }),
    ];

    const { projects, nextCursor } = await fetchProjectPage({
      sortBy: "top",
      limit: 2,
    });

    expect(projects.map((p) => p.slug)).toEqual([
      "pijar-mahir",
      "other-project",
    ]);
    expect(projects[0].likes).toBe(1);
    // A full page gets a cursor, built from the last card's real counts.
    expect(nextCursor).toEqual(expect.any(String));
  });

  it("returns an empty list when there are no projects", async () => {
    h.state.selectRows = [];

    await expect(
      fetchProjectPage({ sortBy: "newest", limit: 20 })
    ).resolves.toEqual({ projects: [], nextCursor: null });
  });

  it("throws when the projects query rejects", async () => {
    h.state.failKeys = ["slug"];

    await expect(
      fetchProjectPage({ sortBy: "newest", limit: 20 })
    ).rejects.toThrow("mocked db failure");
  });
});
