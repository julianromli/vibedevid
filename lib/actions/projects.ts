import { eq } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "@/lib/db";
import { categories, projects, users } from "@/lib/db/schema";
import {
  alignProjectImages,
  INVALID_PROJECT_IMAGE_MESSAGE,
} from "@/lib/project-images";
import type {
  ProjectFieldErrors,
  ProjectSubmissionInput,
} from "@/lib/project-submission";
import {
  buildProjectFieldErrors,
  buildProjectSubmissionSchema,
  parseProjectFormData,
  parseResultToFieldErrors,
} from "@/lib/project-submission";
import { mutationBlockReason } from "@/lib/server/account-status";
import { getServerSession, requireUser } from "@/lib/server/auth";
import { getProjectIdBySlug } from "@/lib/server/project-slug";
import {
  claimProvisionalUploadKey,
  forgetProjectUpload,
  listOwnedProjectUploads,
  syncProjectUploadAttachments,
} from "@/lib/server/project-uploads";
import { fetchFavicon, resolveProjectFavicon } from "../favicon-utils";
import { insertWithUniqueSlug, slugifyTitle } from "../slug";

type SubmitProjectFieldErrors = ProjectFieldErrors;

interface SubmitProjectResult {
  error?: string;
  fieldErrors?: SubmitProjectFieldErrors;
  slug?: string;
  success: boolean;
}

// The validated submission model is the shared ProjectSubmissionInput.
type SubmitProjectInput = ProjectSubmissionInput;

interface ProvisionalUploadCleanupResult {
  deletedCount: number;
  success: boolean;
}

const UNEXPECTED_ERROR_MESSAGE = "An unexpected error occurred";
const VALIDATION_ERROR_MESSAGE =
  "Please fix the highlighted fields and try again";

interface SubmitProjectValidationSuccess {
  data: SubmitProjectInput;
  success: true;
}

interface SubmitProjectValidationFailure {
  result: SubmitProjectResult;
  success: false;
}

const buildValidationErrorResult = (error: z.ZodError): SubmitProjectResult => {
  const fieldErrors = buildProjectFieldErrors(error);
  const [firstFieldError] = Object.values(fieldErrors).flat();

  return {
    success: false,
    error: firstFieldError || VALIDATION_ERROR_MESSAGE,
    fieldErrors,
  };
};

export function validateAndNormalizeSubmitProjectInput(
  formData: FormData,
  activeCategoryNames: readonly string[]
): Promise<SubmitProjectValidationSuccess | SubmitProjectValidationFailure> {
  // Run inside the executor so a throw becomes a rejection, as with `async`.
  return new Promise((resolve) => {
    resolve(validateSubmitProjectInput(formData, activeCategoryNames));
  });
}

function validateSubmitProjectInput(
  formData: FormData,
  activeCategoryNames: readonly string[]
): SubmitProjectValidationSuccess | SubmitProjectValidationFailure {
  const parsed = parseProjectFormData(formData);
  if (!parsed.ok) {
    return {
      success: false,
      result: {
        success: false,
        fieldErrors: parseResultToFieldErrors(parsed.issues),
        error: parsed.issues[0]?.message || VALIDATION_ERROR_MESSAGE,
      },
    };
  }

  const schema = buildProjectSubmissionSchema(activeCategoryNames);
  const parsedInput = schema.safeParse(parsed.input);

  if (!parsedInput.success) {
    return {
      success: false,
      result: buildValidationErrorResult(parsedInput.error),
    };
  }

  return {
    success: true,
    data: parsedInput.data,
  };
}

const cleanupProvisionalUploadByKey = async (
  imageKey: string | null | undefined
): Promise<ProvisionalUploadCleanupResult> => {
  const normalizedKey = imageKey?.trim();

  if (!normalizedKey) {
    return {
      success: true,
      deletedCount: 0,
    };
  }

  try {
    const { deleteUploadthingFiles } = await import("../uploadthing");
    return await deleteUploadthingFiles(normalizedKey);
  } catch {
    return {
      success: false,
      deletedCount: 0,
    };
  }
};

const getActiveCategoryNames = async (): Promise<{
  data: string[];
  error: string | null;
}> => {
  const db = getDb();

  try {
    const data = await db
      .select({ name: categories.name })
      .from(categories)
      .where(eq(categories.isActive, true));

    return {
      data: data.map((category) => category.name).filter(Boolean),
      error: null,
    };
  } catch {
    return {
      data: [],
      error: "Unable to validate project category right now",
    };
  }
};

const resolveAuthorId = async (
  authenticatedUserId: string,
  providedUserId: string
): Promise<string> => {
  const candidateUserId =
    providedUserId.trim() === authenticatedUserId
      ? providedUserId.trim()
      : authenticatedUserId;
  const db = getDb();
  const [profile] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, candidateUserId))
    .limit(1);

  return profile?.id || authenticatedUserId;
};

const insertProject = (
  input: SubmitProjectInput,
  authorId: string,
  faviconUrl: string,
  slug: string
) => {
  const db = getDb();
  return db
    .insert(projects)
    .values({
      title: input.title,
      description: input.description,
      category: input.category,
      websiteUrl: input.websiteUrl,
      imageUrl: input.imageUrls[0] ?? null,
      imageUrls: input.imageUrls,
      imageKeys: input.imageKeys,
      tagline: input.tagline || null,
      faviconUrl,
      authorId,
      tags: input.tags,
      slug,
    })
    .returning({ slug: projects.slug, id: projects.id });
};

const createProjectWithRetry = async (
  input: SubmitProjectInput,
  authorId: string,
  faviconUrl: string
): Promise<SubmitProjectResult & { id?: number }> => {
  const baseSlug = slugifyTitle(input.title);

  try {
    const { slug, result } = await insertWithUniqueSlug(
      baseSlug,
      (candidateSlug) =>
        insertProject(input, authorId, faviconUrl, candidateSlug)
    );
    const id = result[0]?.id;
    return { success: true, slug, id };
  } catch (error) {
    console.error("Create project failed:", error);
    return { success: false, error: UNEXPECTED_ERROR_MESSAGE };
  }
};

async function resolveStoredImages(
  userId: string,
  input: SubmitProjectInput,
  existing: {
    projectId: number | null;
    imageUrls: string[];
    imageKeys: string[];
  }
): Promise<
  | { ok: true; imageUrls: string[]; imageKeys: string[] }
  | { ok: false; error: string }
> {
  const knownUploads = await listOwnedProjectUploads(userId, input.imageKeys);
  return alignProjectImages({
    submittedUrls: input.imageUrls,
    submittedKeys: input.imageKeys,
    knownUploads,
    actorUserId: userId,
    projectId: existing.projectId,
    existingUrls: existing.imageUrls,
    existingKeys: existing.imageKeys,
  });
}

export async function cleanupProjectProvisionalUpload(
  imageKey: string
): Promise<ProvisionalUploadCleanupResult> {
  const session = await getServerSession();

  if (!session?.user) {
    return {
      success: false,
      deletedCount: 0,
    };
  }

  const ownedKey = await claimProvisionalUploadKey(session.user.id, imageKey);
  if (!ownedKey) {
    return {
      success: false,
      deletedCount: 0,
    };
  }

  const result = await cleanupProvisionalUploadByKey(ownedKey);
  if (result.success && result.deletedCount > 0) {
    await forgetProjectUpload(ownedKey);
  }
  return result;
}

export async function cleanupReplacedProjectProvisionalUpload(
  previousImageKey: string,
  nextImageKey: string
): Promise<ProvisionalUploadCleanupResult> {
  const session = await getServerSession();

  if (!session?.user) {
    return {
      success: false,
      deletedCount: 0,
    };
  }

  const normalizedPreviousKey = previousImageKey.trim();
  const normalizedNextKey = nextImageKey.trim();

  if (!normalizedPreviousKey || normalizedPreviousKey === normalizedNextKey) {
    return {
      success: true,
      deletedCount: 0,
    };
  }

  return cleanupProjectProvisionalUpload(normalizedPreviousKey);
}

async function resolveProjectIdFromSlug(
  projectSlug: string
): Promise<{ ok: true; projectId: number } | { ok: false; error: string }> {
  if (
    !projectSlug ||
    typeof projectSlug !== "string" ||
    projectSlug.trim() === ""
  ) {
    return { ok: false, error: "Project slug is required" };
  }

  const projectIdStr = await getProjectIdBySlug(projectSlug.trim());
  if (!projectIdStr) {
    return { ok: false, error: "Project not found" };
  }

  const projectId = Number(projectIdStr);
  if (!Number.isInteger(projectId)) {
    return { ok: false, error: "Project not found" };
  }
  return { ok: true, projectId };
}

// Preserve the existing favicon unless the website URL actually changed —
// avoids a network fetch + surprise favicon swap on unrelated edits.
async function resolveEditedFavicon(
  input: SubmitProjectInput,
  existingWebsiteUrl: string | null
): Promise<string | undefined> {
  const websiteChanged =
    (input.websiteUrl ?? null) !== (existingWebsiteUrl ?? null);
  // A favicon the user entered always wins.
  const enteredFavicon = input.faviconUrl ?? undefined;
  if (enteredFavicon || !websiteChanged || !input.websiteUrl) {
    return enteredFavicon;
  }
  try {
    return await fetchFavicon(input.websiteUrl);
  } catch (e) {
    console.warn("Failed to fetch favicon, keeping existing", e);
    return undefined;
  }
}

async function deleteRemovedProjectImages(
  previousKeys: string[],
  keptKeys: string[]
): Promise<void> {
  const removedKeys = previousKeys.filter(
    (key) => key && !keptKeys.includes(key)
  );
  if (removedKeys.length === 0) {
    return;
  }
  try {
    const { deleteUploadthingFiles } = await import("../uploadthing");
    await deleteUploadthingFiles(removedKeys);
    await Promise.all(removedKeys.map((key) => forgetProjectUpload(key)));
  } catch (cleanupError) {
    console.warn("Failed to delete removed project images:", cleanupError);
  }
}

export async function editProject(projectSlug: string, formData: FormData) {
  const resolved = await resolveProjectIdFromSlug(projectSlug);
  if (!resolved.ok) {
    return { success: false, error: resolved.error };
  }
  const { projectId } = resolved;

  let user: Awaited<ReturnType<typeof requireUser>>;
  try {
    user = await requireUser();
  } catch {
    return { success: false, error: "You must be logged in to edit projects" };
  }

  const blocked = await mutationBlockReason(user.id);
  if (blocked) {
    return { success: false, error: blocked };
  }

  const db = getDb();

  try {
    const [project] = await db
      .select({
        authorId: projects.authorId,
        websiteUrl: projects.websiteUrl,
        faviconUrl: projects.faviconUrl,
        imageUrl: projects.imageUrl,
        imageUrls: projects.imageUrls,
        imageKeys: projects.imageKeys,
      })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) {
      return { success: false, error: "Project not found" };
    }

    if (project.authorId !== user.id) {
      return { success: false, error: "You can only edit your own projects" };
    }

    const parsed = parseProjectFormData(formData);
    if (!parsed.ok) {
      return {
        success: false,
        fieldErrors: parseResultToFieldErrors(parsed.issues),
        error: parsed.issues[0]?.message || VALIDATION_ERROR_MESSAGE,
      };
    }

    const activeCategories = await getActiveCategoryNames();
    if (activeCategories.error) {
      return { success: false, error: "Could not load categories. Try again." };
    }
    const activeCategoryNames = activeCategories.data;
    const existingUrls = [
      ...(project.imageUrls ?? []),
      ...(project.imageUrl ? [project.imageUrl] : []),
    ];
    const validation = buildProjectSubmissionSchema(activeCategoryNames, {
      grandfatheredImageUrls: existingUrls,
    }).safeParse(parsed.input);

    if (!validation.success) {
      return buildValidationErrorResult(validation.error);
    }

    const input = validation.data;
    const aligned = await resolveStoredImages(user.id, input, {
      projectId,
      imageUrls: existingUrls,
      imageKeys: project.imageKeys ?? [],
    });
    if (!aligned.ok) {
      return {
        success: false,
        error: aligned.error,
        fieldErrors: { image_urls: [aligned.error] },
      };
    }

    const faviconUrl = await resolveEditedFavicon(input, project.websiteUrl);

    await db
      .update(projects)
      .set({
        title: input.title,
        description: input.description,
        category: input.category,
        websiteUrl: input.websiteUrl,
        imageUrl: aligned.imageUrls[0] ?? null,
        imageUrls: aligned.imageUrls,
        imageKeys: aligned.imageKeys,
        tagline: input.tagline || null,
        ...(faviconUrl && { faviconUrl }),
        tags: input.tags,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, projectId));

    await syncProjectUploadAttachments(user.id, projectId, aligned.imageKeys);

    await deleteRemovedProjectImages(
      project.imageKeys ?? [],
      aligned.imageKeys
    );

    return { success: true, slug: projectSlug };
  } catch (error) {
    console.error("Edit project error:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

export async function deleteProject(projectSlug: string) {
  const resolved = await resolveProjectIdFromSlug(projectSlug);
  if (!resolved.ok) {
    return { success: false, error: resolved.error };
  }
  const { projectId } = resolved;

  let user: Awaited<ReturnType<typeof requireUser>>;
  try {
    user = await requireUser();
  } catch {
    return {
      success: false,
      error: "You must be logged in to delete projects",
    };
  }

  const blocked = await mutationBlockReason(user.id);
  if (blocked) {
    return { success: false, error: blocked };
  }

  const db = getDb();

  try {
    const [project] = await db
      .select({ authorId: projects.authorId, imageKeys: projects.imageKeys })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) {
      return { success: false, error: "Project not found" };
    }

    if (project.authorId !== user.id) {
      return { success: false, error: "You can only delete your own projects" };
    }

    // One DELETE. comments, likes, and views use ON DELETE CASCADE.
    // A single statement is already atomic, so no transaction is needed.
    await db.delete(projects).where(eq(projects.id, projectId));

    // Cleanup runs after the rows are gone. Deleting images first would leave
    // the project row surviving with broken images if the DB deletes failed.
    if (project.imageKeys?.length) {
      try {
        const { deleteUploadthingFiles } = await import("../uploadthing");
        await deleteUploadthingFiles(project.imageKeys);
        await Promise.all(
          project.imageKeys.map((key) => forgetProjectUpload(key))
        );
      } catch {
        console.warn(
          "Failed to cleanup uploaded images for deleted project:",
          projectSlug
        );
      }
    }

    console.log(
      "[Delete Project] Successfully deleted project with slug:",
      projectSlug
    );
    return { success: true };
  } catch (error) {
    console.error("Delete project error:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

export async function submitProject(
  formData: FormData,
  userId: string
): Promise<SubmitProjectResult> {
  let provisionalImageKeys: string[] = [];
  let actorId = "";

  try {
    const session = await getServerSession();

    if (!session?.user) {
      return {
        success: false,
        error: "You must be logged in to submit projects",
      };
    }
    actorId = session.user.id;

    const blocked = await mutationBlockReason(actorId);
    if (blocked) {
      return { success: false, error: blocked };
    }

    const activeCategories = await getActiveCategoryNames();
    if (activeCategories.error) {
      return { success: false, error: activeCategories.error };
    }

    const validationResult = await validateAndNormalizeSubmitProjectInput(
      formData,
      activeCategories.data
    );
    if (!validationResult.success) {
      return validationResult.result;
    }

    const input = validationResult.data;
    const aligned = await resolveStoredImages(actorId, input, {
      projectId: null,
      imageUrls: [],
      imageKeys: [],
    });
    if (!aligned.ok) {
      return {
        success: false,
        error: aligned.error || INVALID_PROJECT_IMAGE_MESSAGE,
        fieldErrors: { image_urls: [aligned.error] },
      };
    }

    provisionalImageKeys = aligned.imageKeys;
    const storedInput = {
      ...input,
      imageUrls: aligned.imageUrls,
      imageKeys: aligned.imageKeys,
    };

    const [faviconUrl, authorId] = await Promise.all([
      resolveProjectFavicon(input),
      resolveAuthorId(session.user.id, userId),
    ]);

    const result = await createProjectWithRetry(
      storedInput,
      authorId,
      faviconUrl
    );
    if (!(result.success && result.slug) || typeof result.id !== "number") {
      await cleanupOwnedProvisionalKeys(actorId, aligned.imageKeys);
      return result.success
        ? { success: false, error: UNEXPECTED_ERROR_MESSAGE }
        : result;
    }

    await syncProjectUploadAttachments(actorId, result.id, aligned.imageKeys);
    return { success: true, slug: result.slug };
  } catch {
    await cleanupOwnedProvisionalKeys(actorId, provisionalImageKeys);
    return { success: false, error: UNEXPECTED_ERROR_MESSAGE };
  }
}

async function cleanupOwnedProvisionalKeys(userId: string, keys: string[]) {
  if (!userId) {
    return;
  }
  for (const key of keys) {
    // biome-ignore lint/performance/noAwaitInLoops: best-effort cleanup kept serial so a failed submit never fans out DB and Uploadthing calls
    const ownedKey = await claimProvisionalUploadKey(userId, key);
    if (!ownedKey) {
      continue;
    }
    const result = await cleanupProvisionalUploadByKey(ownedKey);
    if (result.success && result.deletedCount > 0) {
      await forgetProjectUpload(ownedKey);
    }
  }
}
