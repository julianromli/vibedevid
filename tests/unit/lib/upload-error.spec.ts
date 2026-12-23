import { UploadThingError } from "uploadthing/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vite-plus/test";
import { i18nInit, syncI18nLocale } from "@/i18n";
import { DEFAULT_LOCALE } from "@/lib/locale";
import { uploadErrorMessage } from "@/lib/upload-error";
import en from "@/messages/en.json";
import id from "@/messages/id.json";

describe("uploadErrorMessage", () => {
  beforeAll(async () => {
    await i18nInit;
  });

  afterEach(() => {
    syncI18nLocale(DEFAULT_LOCALE);
    vi.restoreAllMocks();
  });

  it("hides request URLs and status codes, and logs the raw error", () => {
    // QA: the avatar toast read "Request to http://localhost:3000/api/uploadthing?… failed with status 503".
    syncI18nLocale("en");
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = new UploadThingError({
      code: "INTERNAL_SERVER_ERROR",
      message:
        "Request to http://localhost:3000/api/uploadthing?actionType=upload&slug=avatarUploader failed with status 503",
    });

    const message = uploadErrorMessage(error);

    expect(message).toBe(en.toast.uploadFailed);
    expect(message).not.toContain("http");
    expect(log).toHaveBeenCalledWith("Upload failed:", error);
  });

  it("follows the locale", () => {
    syncI18nLocale("id");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(uploadErrorMessage(new Error("boom"))).toBe(id.toast.uploadFailed);
  });

  it("explains errors the user can fix", () => {
    syncI18nLocale("en");
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(
      uploadErrorMessage(
        new UploadThingError({
          code: "BAD_REQUEST",
          message: "Invalid config: FileSizeMismatch",
        })
      )
    ).toBe(en.toast.uploadTooLarge);
    expect(
      uploadErrorMessage(
        new UploadThingError({
          code: "TOO_MANY_FILES",
          message: "Upload one image at a time",
        })
      )
    ).toBe(en.toast.uploadTooMany);
    expect(
      uploadErrorMessage(
        new UploadThingError({
          code: "FORBIDDEN",
          message: "Your account is suspended",
        })
      )
    ).toBe("Your account is suspended");
  });
});
