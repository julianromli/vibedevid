import { describe, expect, it } from "vite-plus/test";
import type { ProjectSubmissionInput } from "@/lib/project-submission";
import {
  buildProjectFieldErrors,
  buildProjectSubmissionSchema,
  formatProjectFieldErrors,
  PROJECT_FORM_FIELDS,
  PROJECT_LIMITS,
  projectSubmissionPayloadSchema,
} from "@/lib/project-submission";
import { defined } from "@/tests/unit/helpers/defined";

/**
 * Shape-regression tests for the shared Project submission validation module.
 * Pure zod — no database, no React. These lock the contract that both the
 * submit and edit flows (client and server) consume.
 */

function inputOf(
  overrides: Partial<ProjectSubmissionInput> = {}
): ProjectSubmissionInput {
  return {
    title: "Pijar Mahir",
    tagline: "",
    description:
      "A learning platform for Indonesian students that helps them prepare for national exams with video lessons and practice questions.",
    category: "education",
    websiteUrl: "",
    faviconUrl: null,
    imageUrls: ["https://utfs.io/f/key-1"],
    imageKeys: ["key-1"],
    tags: ["edtech"],
    ...overrides,
  };
}

function validate(
  input: ProjectSubmissionInput,
  categoryNames?: readonly string[]
) {
  return buildProjectSubmissionSchema(categoryNames).safeParse(input);
}

describe("PROJECT_LIMITS — one truth for field bounds", () => {
  it("exposes the limits both clients and server previously duplicated", () => {
    expect(PROJECT_LIMITS.MAX_TITLE_LENGTH).toBe(120);
    expect(PROJECT_LIMITS.MIN_TITLE_LENGTH).toBe(3);
    expect(PROJECT_LIMITS.MAX_TAGLINE_LENGTH).toBe(160);
    expect(PROJECT_LIMITS.MIN_TAGLINE_LENGTH).toBe(10);
    expect(PROJECT_LIMITS.MAX_DESCRIPTION_LENGTH).toBe(1600);
    expect(PROJECT_LIMITS.MIN_DESCRIPTION_LENGTH).toBe(30);
    expect(PROJECT_LIMITS.MIN_DESCRIPTION_WORDS).toBe(5);
    expect(PROJECT_LIMITS.MAX_TAG_COUNT).toBe(10);
    expect(PROJECT_LIMITS.MAX_TAG_LENGTH).toBe(32);
    expect(PROJECT_LIMITS.MAX_IMAGE_COUNT).toBe(10);
  });
});

describe("projectSubmissionPayloadSchema — the server function input", () => {
  it("accepts the typed submission object", () => {
    expect(projectSubmissionPayloadSchema.safeParse(inputOf()).success).toBe(
      true
    );
  });

  it("rejects a non-array list field", () => {
    const result = projectSubmissionPayloadSchema.safeParse({
      ...inputOf(),
      imageUrls: "not-a-list",
    });
    expect(result.success).toBe(false);
  });
});

describe("websiteUrl normalization", () => {
  it("normalizes a bare host into https when valid", () => {
    const result = validate(inputOf({ websiteUrl: "example.com" }), [
      "education",
    ]);
    expect(result.success).toBe(true);
    expect(result.data?.websiteUrl).toBe("https://example.com");
  });
});

describe("buildProjectSubmissionSchema — per-field rules", () => {
  it("accepts a valid submission", () => {
    const result = validate(inputOf(), ["education"]);
    expect(result.success).toBe(true);
  });

  it("rejects short titles with the server message", () => {
    const result = validate(inputOf({ title: "ab" }), ["education"]);
    expect(result.success).toBe(false);
    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.title).toContain("Title must be at least 3 characters");
  });

  it("rejects taglines in the forbidden mid-range (1-9 chars)", () => {
    const result = validate(inputOf({ tagline: "short" }), ["education"]);
    expect(result.success).toBe(false);
    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.tagline).toContain(
      "Tagline must be at least 10 characters or left empty"
    );
  });

  it("accepts an empty tagline", () => {
    const result = validate(inputOf({ tagline: "" }), ["education"]);
    expect(result.success).toBe(true);
  });

  it("rejects descriptions with too few meaningful words", () => {
    const result = validate(
      inputOf({
        description: "hello world !!! ... ... ... ... ... ... ...",
      }),
      ["education"]
    );
    expect(result.success).toBe(false);
    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.description).toContain(
      "Description must clearly explain what your project does"
    );
  });

  it("rejects a website url the normalizer cannot canonicalize", () => {
    const result = validate(inputOf({ websiteUrl: "not a url" }), [
      "education",
    ]);
    expect(result.success).toBe(false);
    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.website_url).toContain("Enter a valid website URL");
  });

  it("rejects screenshots that are not uploaded or a GitHub preview", () => {
    const result = validate(
      inputOf({
        imageUrls: ["https://img.example.com/1.png"],
      }),
      ["education"]
    );
    expect(result.success).toBe(false);
    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.image_urls?.[0]).toContain("uploaded images");
  });

  it("rejects empty image lists", () => {
    const result = validate(inputOf({ imageUrls: [] }), ["education"]);
    expect(result.success).toBe(false);
    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.image_urls).toContain(
      "At least one project screenshot is required"
    );
  });

  it("normalizes and dedupes tags", () => {
    const result = validate(inputOf({ tags: ["EdTech", "edtech", "  AI  "] }), [
      "education",
    ]);
    expect(result.success).toBe(true);
    if (!result.success) {
      throw new Error("Expected the schema to accept the input");
    }
    expect(result.data.tags).toEqual(["edtech", "ai"]);
  });

  it("rejects too many tags", () => {
    const manyTags = Array.from({ length: 11 }, (_, index) => `tag-${index}`);
    const result = validate(inputOf({ tags: manyTags }), ["education"]);
    expect(result.success).toBe(false);
    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.tags).toContain("Use 10 tags or fewer");
  });

  it("rejects inactive categories when category names are provided", () => {
    const result = validate(inputOf({ category: "obsolete" }), ["education"]);
    expect(result.success).toBe(false);
    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.category).toContain("Choose an active category");
  });

  it("accepts any category when no category names are provided (edit path)", () => {
    const result = validate(inputOf({ category: "anything" }));
    expect(result.success).toBe(true);
  });
});

describe("buildProjectFieldErrors + formatProjectFieldErrors — error keys", () => {
  it("maps camelCase schema keys to snake_case form field names", () => {
    const result = validate(inputOf({ websiteUrl: "not a url" }), [
      "education",
    ]);
    expect(result.success).toBe(false);

    const fieldErrors = buildProjectFieldErrors(
      defined(result.error, "result.error")
    );
    expect(fieldErrors.website_url).toContain("Enter a valid website URL");
    expect(fieldErrors).not.toHaveProperty("websiteUrl");
  });

  it("formats field errors into a single human-readable string", () => {
    const result = validate(
      inputOf({
        title: "ab",
        imageUrls: [],
      }),
      ["education"]
    );
    expect(result.success).toBe(false);

    const formatted = formatProjectFieldErrors(
      buildProjectFieldErrors(defined(result.error, "result.error"))
    );
    expect(formatted).toContain("Title: Title must be at least 3 characters");
    expect(formatted).toContain(
      "Screenshots: At least one project screenshot is required"
    );
  });
});

describe("PROJECT_FORM_FIELDS — form field names", () => {
  it("uses the same field names across flows", () => {
    expect(PROJECT_FORM_FIELDS.title).toBe("title");
    expect(PROJECT_FORM_FIELDS.websiteUrl).toBe("website_url");
    expect(PROJECT_FORM_FIELDS.imageUrls).toBe("image_urls");
    expect(PROJECT_FORM_FIELDS.imageKeys).toBe("image_keys");
    expect(PROJECT_FORM_FIELDS.tags).toBe("tags");
  });
});

describe("favicon_url", () => {
  it("is optional", () => {
    const result = validate(inputOf());
    expect(result.success).toBe(true);
    expect(result.data?.faviconUrl).toBeNull();
  });

  it("keeps an https URL", () => {
    const result = validate(
      inputOf({ faviconUrl: " https://vibeboard.app/icon.png " })
    );
    expect(result.success).toBe(true);
    expect(result.data?.faviconUrl).toBe("https://vibeboard.app/icon.png");
  });

  it.each([
    "http://vibeboard.app/icon.png",
    "vibeboard.app/icon.png",
    "javascript:alert(1)",
    "https://user:pass@vibeboard.app/icon.png",
  ])("rejects %s with a labelled error", (value) => {
    const result = validate(inputOf({ faviconUrl: value }));
    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }
    const formatted = formatProjectFieldErrors(
      buildProjectFieldErrors(result.error)
    );
    expect(formatted).toContain(
      "Favicon URL: Enter an https URL for the favicon"
    );
  });
});

describe("favicon_url on the edit flow", () => {
  it("accepts a typed input that leaves faviconUrl out (the edit form never sends it)", () => {
    const { faviconUrl: _omitted, ...withoutFavicon } = inputOf();
    const result = buildProjectSubmissionSchema().safeParse(withoutFavicon);
    expect(result.success).toBe(true);
    expect(result.data?.faviconUrl).toBeNull();
  });
});
