import i18n from "i18next";

/**
 * A short, translated message for a failed UploadThing upload.
 *
 * UploadThing errors can carry request URLs and status codes ("Request to
 * http://…/api/uploadthing?… failed with status 503"). Those go to the console;
 * the user sees why the upload failed only when it is something they can fix.
 */
export function uploadErrorMessage(error: unknown): string {
  console.error("Upload failed:", error);

  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
  const message = error instanceof Error ? error.message : "";

  if (code === "TOO_LARGE" || message.includes("FileSizeMismatch")) {
    return i18n.t("toast.uploadTooLarge");
  }
  if (
    code === "TOO_MANY_FILES" ||
    code === "FILE_LIMIT_EXCEEDED" ||
    message.includes("FileCountMismatch")
  ) {
    return i18n.t("toast.uploadTooMany");
  }
  if (message.includes("InvalidFileType")) {
    return i18n.t("toast.uploadWrongType");
  }
  // Our upload middleware rejects suspended or rate-limited accounts with
  // FORBIDDEN and a message written for the user.
  if (code === "FORBIDDEN" && message) {
    return message;
  }
  return i18n.t("toast.uploadFailed");
}
