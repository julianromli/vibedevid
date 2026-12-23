import { z } from "zod";
import { isAllowedProjectImageUrl } from "@/lib/project-images";
import { normalizeProjectWebsiteUrl } from "@/lib/project-url";

/**
 * Project submission validation — one truth for the submit and edit flows.
 *
 * This module is dependency-light (zod + pure helpers only) so it is importable
 * from both the server actions and the client forms. It owns:
 *   - PROJECT_FORM_FIELDS: schema key -> form field name (error keys + input ids)
 *   - PROJECT_LIMITS: every min/max constant
 *   - projectSubmissionPayloadSchema: the typed object the server functions accept
 *   - buildProjectSubmissionSchema(): the field rules, run on that object
 *   - the zod-issue -> fieldErrors flattening and display formatting
 */

export const PROJECT_FORM_FIELDS = {
  title: "title",
  tagline: "tagline",
  description: "description",
  category: "category",
  websiteUrl: "website_url",
  faviconUrl: "favicon_url",
  imageUrls: "image_urls",
  imageKeys: "image_keys",
  tags: "tags",
} as const;

export type ProjectFormFieldName =
  (typeof PROJECT_FORM_FIELDS)[keyof typeof PROJECT_FORM_FIELDS];

export const PROJECT_LIMITS = {
  MIN_TITLE_LENGTH: 3,
  MAX_TITLE_LENGTH: 120,
  MIN_TAGLINE_LENGTH: 10,
  MAX_TAGLINE_LENGTH: 160,
  MIN_DESCRIPTION_LENGTH: 30,
  MAX_DESCRIPTION_LENGTH: 1600,
  MIN_DESCRIPTION_WORDS: 5,
  MAX_TAG_COUNT: 10,
  MAX_TAG_LENGTH: 32,
  MAX_IMAGE_COUNT: 10,
} as const;

export type ProjectFieldErrors = Partial<
  Record<ProjectFormFieldName, string[]>
>;

/**
 * The typed object the submit and edit server functions accept. It only checks
 * types: the field rules run in the handler (buildProjectSubmissionSchema) so
 * a rule failure comes back as fieldErrors instead of a thrown error.
 */
export const projectSubmissionPayloadSchema = z.object({
  category: z.string(),
  description: z.string(),
  /** Optional https URL the user picked. Null means derive it from the website. */
  faviconUrl: z.string().nullable(),
  imageKeys: z.array(z.string()),
  imageUrls: z.array(z.string()),
  tagline: z.string(),
  tags: z.array(z.string()),
  title: z.string(),
  websiteUrl: z.string().nullable(),
});

/** The submission model shared by submit, edit, and client pre-checks. */
export type ProjectSubmissionInput = z.infer<
  typeof projectSubmissionPayloadSchema
>;

const LETTER_OR_NUMBER_PATTERN = /[a-z0-9]/iu;
const DESCRIPTION_WORD_PATTERN = /[a-z0-9][a-z0-9'+.#/-]*/giu;

const hasLettersOrNumbers = (value: string): boolean =>
  LETTER_OR_NUMBER_PATTERN.test(value);

const hasMeaningfulDescription = (value: string): boolean => {
  const words = value.match(DESCRIPTION_WORD_PATTERN) ?? [];
  return words.length >= PROJECT_LIMITS.MIN_DESCRIPTION_WORDS;
};

const addFieldIssue = (
  ctx: z.RefinementCtx,
  message: string,
  path: ProjectFormFieldName
) => {
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message,
    path: [path],
  });
};

const titleSchema = z
  .string()
  .trim()
  .min(
    PROJECT_LIMITS.MIN_TITLE_LENGTH,
    `Title must be at least ${PROJECT_LIMITS.MIN_TITLE_LENGTH} characters`
  )
  .max(
    PROJECT_LIMITS.MAX_TITLE_LENGTH,
    `Title must be ${PROJECT_LIMITS.MAX_TITLE_LENGTH} characters or fewer`
  )
  .refine(hasLettersOrNumbers, "Title must include letters or numbers");

const taglineSchema = z
  .string()
  .trim()
  .max(
    PROJECT_LIMITS.MAX_TAGLINE_LENGTH,
    `Tagline must be ${PROJECT_LIMITS.MAX_TAGLINE_LENGTH} characters or fewer`
  )
  .refine(
    (value) =>
      value.length === 0 || value.length >= PROJECT_LIMITS.MIN_TAGLINE_LENGTH,
    `Tagline must be at least ${PROJECT_LIMITS.MIN_TAGLINE_LENGTH} characters or left empty`
  )
  .refine(
    (value) => value.length === 0 || hasLettersOrNumbers(value),
    "Tagline must include letters or numbers"
  );

const descriptionSchema = z
  .string()
  .trim()
  .min(
    PROJECT_LIMITS.MIN_DESCRIPTION_LENGTH,
    `Description must be at least ${PROJECT_LIMITS.MIN_DESCRIPTION_LENGTH} characters`
  )
  .max(
    PROJECT_LIMITS.MAX_DESCRIPTION_LENGTH,
    `Description must be ${PROJECT_LIMITS.MAX_DESCRIPTION_LENGTH} characters or fewer`
  )
  .refine(
    hasMeaningfulDescription,
    "Description must clearly explain what your project does"
  );

const categorySchema = z.string().trim().min(1, "Category is required");

/** Accepts the raw string the user typed, or null; normalizes it to https. */
const websiteUrlSchema = z
  .string()
  .or(z.null())
  .transform((value, ctx) => {
    if (!value) {
      return null;
    }

    const normalized = normalizeProjectWebsiteUrl(value);
    if (!normalized) {
      addFieldIssue(
        ctx,
        "Enter a valid website URL",
        PROJECT_FORM_FIELDS.websiteUrl
      );
      return z.NEVER;
    }

    return normalized;
  });

function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

// Optional: null means "keep the stored one / derive it from the website".
const faviconUrlSchema = z
  .string()
  .nullish()
  .transform((value, ctx) => {
    const trimmed = value?.trim() ?? "";
    if (!trimmed) {
      return null;
    }
    if (trimmed.length > 2048 || !isHttpsUrl(trimmed)) {
      addFieldIssue(
        ctx,
        "Enter an https URL for the favicon",
        PROJECT_FORM_FIELDS.faviconUrl
      );
      return z.NEVER;
    }
    return trimmed;
  });

const buildImageUrlsSchema = (isAllowedUrl: (url: string) => boolean) =>
  z
    .array(
      z
        .string()
        .trim()
        .min(1, "Image URLs cannot be blank")
        .max(2048, "Image URL is too long")
        .refine(
          isAllowedUrl,
          "Screenshots must be uploaded images or a GitHub preview"
        )
    )
    .min(1, "At least one project screenshot is required")
    .max(
      PROJECT_LIMITS.MAX_IMAGE_COUNT,
      `Maximum ${PROJECT_LIMITS.MAX_IMAGE_COUNT} images allowed`
    );

const imageKeysSchema = z
  .array(z.string().trim().min(1).max(512))
  .max(
    PROJECT_LIMITS.MAX_IMAGE_COUNT,
    `Maximum ${PROJECT_LIMITS.MAX_IMAGE_COUNT} images allowed`
  );

const tagsSchema = z
  .array(z.string())
  .min(1, "Add at least one tag")
  .max(
    PROJECT_LIMITS.MAX_TAG_COUNT,
    `Use ${PROJECT_LIMITS.MAX_TAG_COUNT} tags or fewer`
  )
  .refine(
    (tags) => tags.every((tag) => tag.trim().length > 0),
    "Tags cannot be blank"
  )
  .refine(
    (tags) => tags.every((tag) => hasLettersOrNumbers(tag)),
    "Tags must include letters or numbers"
  )
  .refine(
    (tags) =>
      tags.every((tag) => tag.trim().length <= PROJECT_LIMITS.MAX_TAG_LENGTH),
    `Each tag must be ${PROJECT_LIMITS.MAX_TAG_LENGTH} characters or fewer`
  )
  .transform((tags) =>
    Array.from(
      new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))
    )
  );

const TYPED_SCHEMA = {
  title: titleSchema,
  tagline: taglineSchema,
  description: descriptionSchema,
  category: categorySchema,
  websiteUrl: websiteUrlSchema,
  faviconUrl: faviconUrlSchema,
  imageKeys: imageKeysSchema,
  tags: tagsSchema,
} as const;

export interface ProjectSubmissionSchemaOptions {
  /**
   * URLs already stored on the project being edited. They stay valid so an
   * older screenshot host does not block an unrelated edit. New URLs still
   * have to pass the allow-list.
   */
  grandfatheredImageUrls?: readonly string[];
}

/** Compose the per-field schemas into the whole-form schema over the typed input. */
export function buildProjectSubmissionSchema(
  categoryNames?: readonly string[],
  options?: ProjectSubmissionSchemaOptions
) {
  const grandfathered = new Set(
    (options?.grandfatheredImageUrls ?? [])
      .map((url) => url.trim())
      .filter(Boolean)
  );
  const objectSchema = z.object({
    ...TYPED_SCHEMA,
    imageUrls: buildImageUrlsSchema(
      (url) => isAllowedProjectImageUrl(url) || grandfathered.has(url)
    ),
  });

  if (!categoryNames || categoryNames.length === 0) {
    return objectSchema;
  }
  return objectSchema.superRefine((input, ctx) => {
    if (!categoryNames.includes(input.category)) {
      addFieldIssue(
        ctx,
        "Choose an active category",
        PROJECT_FORM_FIELDS.category
      );
    }
  });
}

/** Flatten a zod error into fieldErrors keyed by form field name (snake_case). */
export function buildProjectFieldErrors(error: z.ZodError): ProjectFieldErrors {
  const fieldErrors: ProjectFieldErrors = {};

  for (const issue of error.issues) {
    const [path] = issue.path;
    if (typeof path !== "string") {
      continue;
    }

    const fieldName =
      PROJECT_FORM_FIELDS[path as keyof typeof PROJECT_FORM_FIELDS] ??
      (path as ProjectFormFieldName);
    const messages = fieldErrors[fieldName] ?? [];

    if (!messages.includes(issue.message)) {
      messages.push(issue.message);
    }

    fieldErrors[fieldName] = messages;
  }

  return fieldErrors;
}

const FIELD_LABELS: Record<ProjectFormFieldName, string> = {
  title: "Title",
  tagline: "Tagline",
  description: "Description",
  category: "Category",
  website_url: "Website URL",
  favicon_url: "Favicon URL",
  image_urls: "Screenshots",
  image_keys: "Screenshots",
  tags: "Tags",
};

/** Join fieldErrors into a single human-readable error string. */
export function formatProjectFieldErrors(
  fieldErrors: ProjectFieldErrors
): string {
  const messages = Object.entries(fieldErrors)
    .filter(([, errors]) => errors && errors.length > 0)
    .map(([field, errors]) => {
      const fieldName = FIELD_LABELS[field as ProjectFormFieldName] ?? field;
      return `${fieldName}: ${errors?.join(", ")}`;
    });

  return messages.join(". ");
}
