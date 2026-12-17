/**
 * Rules for project screenshot URLs and UploadThing keys.
 *
 * This module is pure (no database) so both the client schema and the server
 * actions can share it. The server passes the rows it loaded for the signed-in
 * user; this function decides which URLs and keys may be stored.
 */

const MAX_IMAGE_URL_LENGTH = 2048;
const GITHUB_PREVIEW_HOST = "opengraph.githubassets.com";

export const INVALID_PROJECT_IMAGE_MESSAGE =
  "One or more screenshots are not valid uploads for your account";

export interface KnownProjectUpload {
  key: string;
  projectId: number | null;
  url: string;
  userId: string;
}

export interface AlignProjectImagesInput {
  actorUserId: string;
  existingKeys: string[];
  existingUrls: string[];
  knownUploads: KnownProjectUpload[];
  /** Null while the project row does not exist yet. */
  projectId: number | null;
  submittedKeys: string[];
  submittedUrls: string[];
}

export type AlignProjectImagesResult =
  | { ok: true; imageUrls: string[]; imageKeys: string[] }
  | { ok: false; error: string };

function isUploadthingHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "utfs.io" ||
    host.endsWith(".utfs.io") ||
    host === "ufs.sh" ||
    host.endsWith(".ufs.sh")
  );
}

export function isGithubPreviewImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.toLowerCase() === GITHUB_PREVIEW_HOST
    );
  } catch {
    return false;
  }
}

/** HTTPS UploadThing file URL, or a GitHub Open Graph preview. */
export function isAllowedProjectImageUrl(url: string): boolean {
  if (typeof url !== "string") {
    return false;
  }
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    return (
      isUploadthingHost(parsed.hostname) || isGithubPreviewImageUrl(trimmed)
    );
  } catch {
    return false;
  }
}

/** True when `url` is an UploadThing file URL for `key` (`https://<host>/f/<key>`). */
function isUploadthingUrlForKey(url: string, key: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      isUploadthingHost(parsed.hostname) &&
      parsed.pathname === `/f/${encodeURIComponent(key)}`
    );
  } catch {
    return false;
  }
}

/**
 * The stored key for an UploadThing URL. Keys are kept only for uploads, so a
 * keyless GitHub preview shifts the indexes: match by URL, never by position.
 */
export function imageKeyForUrl(
  url: string,
  keys: readonly string[]
): string | null {
  return (
    keys
      .find((key) => key.trim() && isUploadthingUrlForKey(url, key.trim()))
      ?.trim() ?? null
  );
}

/** The key stored for an existing screenshot, or "" when it has none. */
function existingKeyFor(
  url: string,
  index: number,
  urls: string[],
  keys: string[]
): string {
  const byUrl = imageKeyForUrl(url, keys);
  if (byUrl) {
    return byUrl;
  }
  // Older rows with non-UploadThing URLs: only trust the index when nothing shifted it.
  return urls.length === keys.length ? (keys[index] ?? "").trim() : "";
}

/** A ledger upload this user submitted for `url`, unattached or on this project. */
function findClaimableUpload(
  input: AlignProjectImagesInput,
  url: string,
  submittedKeys: Set<string>
): KnownProjectUpload | undefined {
  return input.knownUploads.find(
    (row) =>
      (row.url === url || isUploadthingUrlForKey(url, row.key)) &&
      row.userId === input.actorUserId &&
      submittedKeys.has(row.key) &&
      (row.projectId === null || row.projectId === input.projectId)
  );
}

/**
 * The URL and key to store for one submitted screenshot, or null when the
 * server cannot explain it. A null key means the image is stored without one.
 */
function resolveSubmittedImage(
  input: AlignProjectImagesInput,
  url: string,
  submittedKeys: Set<string>
): { url: string; key: string | null } | null {
  const upload = findClaimableUpload(input, url, submittedKeys);
  if (upload) {
    return { url: upload.url, key: upload.key };
  }

  const existingIndex = input.existingUrls.indexOf(url);
  if (existingIndex >= 0) {
    const existingKey = existingKeyFor(
      url,
      existingIndex,
      input.existingUrls,
      input.existingKeys
    );
    if (!existingKey) {
      return { url, key: null };
    }
    return submittedKeys.has(existingKey) ? { url, key: existingKey } : null;
  }

  if (isGithubPreviewImageUrl(url)) {
    return { url, key: null };
  }

  return null;
}

/**
 * Keep only screenshots the server can explain.
 *
 * A new UploadThing file must match a ledger row for this user. A key already
 * stored on this project may stay (rows created before the ledger). A GitHub
 * preview may be stored with no key. Any other URL or key is rejected, and
 * rejected keys are not returned.
 */
export function alignProjectImages(
  input: AlignProjectImagesInput
): AlignProjectImagesResult {
  const submittedKeys = new Set(
    input.submittedKeys.map((key) => key.trim()).filter(Boolean)
  );
  const imageUrls: string[] = [];
  const imageKeys: string[] = [];
  const seen = new Set<string>();
  const seenKeys = new Set<string>();

  for (const rawUrl of input.submittedUrls) {
    const url = rawUrl.trim();
    if (!url || seen.has(url)) {
      continue;
    }
    seen.add(url);

    const image = resolveSubmittedImage(input, url, submittedKeys);
    if (!image) {
      return { ok: false, error: INVALID_PROJECT_IMAGE_MESSAGE };
    }
    if (image.key === null) {
      imageUrls.push(image.url);
      continue;
    }
    // utfs.io and <app>.ufs.sh are the same file: store it once.
    if (seenKeys.has(image.key)) {
      continue;
    }
    seenKeys.add(image.key);
    imageUrls.push(image.url);
    imageKeys.push(image.key);
  }

  if (imageUrls.length === 0) {
    return { ok: false, error: "At least one project screenshot is required" };
  }

  if (imageUrls.length > 10) {
    return { ok: false, error: "Maximum 10 images allowed" };
  }

  return { ok: true, imageUrls, imageKeys };
}
