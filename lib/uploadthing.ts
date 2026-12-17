import type { FileRouter } from "uploadthing/server";
import { createUploadthing, UploadThingError, UTApi } from "uploadthing/server";
import {
  readFileBytes,
  SNIFFED_IMAGE_EXTENSION,
  sniffImageMime,
} from "@/lib/image-sniff";
import { requireUser } from "@/lib/server/auth";
import { recordProjectUpload } from "@/lib/server/project-uploads";
import { getServerRuntimeSecrets } from "@/lib/server/runtime-secrets";
import { isUploadthingTokenShape } from "@/lib/uploadthing-token";
import type { OurFileRouter, UploadedFileMetadata } from "./uploadthing-router";

const ANONYMOUS_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
const PROJECT_IMAGE_LIMITS = { maxFileSize: "4MB", maxFileCount: 10 } as const;

export type { OurFileRouter } from "./uploadthing-router";

const f = createUploadthing();

let utapiInstance: UTApi | null = null;
let cachedUtApiToken: string | null = null;

function withoutCacheFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  if (!(init && "cache" in init)) {
    return fetch(input, init);
  }
  const { cache: _cache, ...rest } = init;
  return fetch(input, rest);
}

function getUtApi() {
  const token = getServerRuntimeSecrets().uploadthingToken.trim();
  if (!token) {
    throw new Error("UPLOADTHING_TOKEN is not configured");
  }
  if (!isUploadthingTokenShape(token)) {
    throw new Error(
      "UPLOADTHING_TOKEN is invalid. Use the base64 token from the UploadThing dashboard."
    );
  }

  if (!utapiInstance || cachedUtApiToken !== token) {
    utapiInstance = new UTApi({
      token,
      fetch: withoutCacheFetch,
    });
    cachedUtApiToken = token;
  }
  return utapiInstance;
}

export type { UploadedFileMetadata } from "./uploadthing-router";

export interface UploadCleanupResult {
  deletedCount: number;
  success: boolean;
}

async function requireAuthenticatedUserId() {
  const user = await requireUser();
  return user.id;
}

function getUfsUrl(file: unknown): string | undefined {
  if (!file || typeof file !== "object") {
    return undefined;
  }
  const ufsUrl = (file as Record<string, unknown>).ufsUrl;
  return typeof ufsUrl === "string" ? ufsUrl : undefined;
}

export async function uploadAnonymousImage(
  file: File
): Promise<{ url: string; key: string }> {
  if (file.size > ANONYMOUS_IMAGE_MAX_BYTES) {
    throw new Error("Foto maksimal 2 MB");
  }

  const bytes = await readFileBytes(file);
  const mime = sniffImageMime(bytes);
  if (!mime) {
    throw new Error("Foto harus JPG, PNG, atau WebP");
  }

  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  const safeFile = new File([body], `avatar${SNIFFED_IMAGE_EXTENSION[mime]}`, {
    type: mime,
    lastModified: Date.now(),
  });

  const uploaded = await getUtApi().uploadFiles(safeFile);
  const payload = Array.isArray(uploaded) ? uploaded[0] : uploaded;

  if (!payload || payload.error || !payload.data) {
    throw new Error(payload?.error?.message ?? "Upload failed");
  }

  const url = payload.data.ufsUrl ?? payload.data.url;
  if (!(url && payload.data.key)) {
    throw new Error("Upload failed");
  }

  return { url, key: payload.data.key };
}

export async function deleteUploadthingFiles(
  fileKeys: string | string[]
): Promise<UploadCleanupResult> {
  const normalizedKeys = (Array.isArray(fileKeys) ? fileKeys : [fileKeys])
    .map((key) => key.trim())
    .filter(Boolean);

  if (normalizedKeys.length === 0) {
    return {
      success: true,
      deletedCount: 0,
    };
  }

  // UTApi returns a class instance; server functions can only serialize plain objects.
  const result = await getUtApi().deleteFiles(normalizedKeys);
  return {
    success: Boolean(result.success),
    deletedCount: Number(result.deletedCount) || 0,
  };
}

export const ourFileRouter = {
  // Only types the server sniffer accepts. With a generic `image` route a GIF or
  // HEIC uploads fine, onUploadComplete rejects it, and UploadThing hides that error.
  projectImageUploader: f({
    "image/jpeg": PROJECT_IMAGE_LIMITS,
    "image/png": PROJECT_IMAGE_LIMITS,
    "image/webp": PROJECT_IMAGE_LIMITS,
  })
    .middleware(async ({ files }) => {
      // maxFileCount applies per MIME type above, so cap the request as a whole.
      if (files.length > PROJECT_IMAGE_LIMITS.maxFileCount) {
        throw new UploadThingError(
          `Upload at most ${PROJECT_IMAGE_LIMITS.maxFileCount} screenshots at once`
        );
      }
      const userId = await requireAuthenticatedUserId();
      return { userId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const ufsUrl = getUfsUrl(file);
      const url = ufsUrl ?? file.url;

      const sniffed = await fetch(url)
        .then(async (response) => {
          if (!response.ok) {
            return null;
          }
          return sniffImageMime(new Uint8Array(await response.arrayBuffer()));
        })
        .catch(() => null);

      if (!sniffed) {
        await deleteUploadthingFiles(file.key);
        throw new Error("Only JPG, PNG, and WebP images are allowed");
      }

      await recordProjectUpload({
        key: file.key,
        url,
        userId: metadata.userId,
      });

      const uploadedFile = {
        uploadedBy: metadata.userId,
        url,
        key: file.key,
        name: file.name,
      } satisfies UploadedFileMetadata;

      return uploadedFile;
    }),

  blogImageUploader: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async () => {
      const userId = await requireAuthenticatedUserId();
      return { userId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const ufsUrl = getUfsUrl(file);
      const url = ufsUrl ?? file.url;

      const uploadedFile = {
        uploadedBy: metadata.userId,
        url,
        key: file.key,
        name: file.name,
      } satisfies UploadedFileMetadata;

      return uploadedFile;
    }),

  avatarUploader: f({ image: { maxFileSize: "2MB", maxFileCount: 1 } })
    .middleware(async () => {
      const userId = await requireAuthenticatedUserId();
      return { userId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const ufsUrl = getUfsUrl(file);
      const url = ufsUrl ?? file.url;
      return {
        uploadedBy: metadata.userId,
        url,
        key: file.key,
        name: file.name,
      } satisfies UploadedFileMetadata;
    }),
} satisfies FileRouter;

// Keep the runtime router in sync with the client-safe `OurFileRouter` type
// declared in `./uploadthing-router`. If this assertion fails, the endpoint
// names or shapes have drifted and the type must be updated.
ourFileRouter satisfies OurFileRouter;
