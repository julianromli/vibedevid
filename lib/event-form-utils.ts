import type { EventFormData } from "@/types/events";

const HTTP_URL_PATTERN = /^https?:\/\/.+/u;

export interface ValidationResult {
  errors: Record<string, string>;
  isValid: boolean;
}

/**
 * Validate URL format (must start with http:// or https://)
 */
export function validateURL(url: string): boolean {
  if (!url || typeof url !== "string") {
    return false;
  }
  return HTTP_URL_PATTERN.test(url);
}

/**
 * Validate event form data
 * Returns validation result with errors for each invalid field
 */
export function validateEventForm(
  data: Partial<EventFormData>
): ValidationResult {
  const errors: Record<string, string> = {};

  // Required field validations
  if (!data.name?.trim()) {
    errors.name = "Nama event wajib diisi";
  }

  if (!data.date?.trim()) {
    errors.date = "Tanggal event wajib diisi";
  }

  if (!data.time?.trim()) {
    errors.time = "Waktu event wajib diisi";
  }

  if (!data.locationType) {
    errors.locationType = "Tipe lokasi wajib dipilih";
  }

  if (!data.locationDetail?.trim()) {
    errors.locationDetail = "Detail lokasi wajib diisi";
  }

  if (!data.description?.trim()) {
    errors.description = "Deskripsi event wajib diisi";
  }

  if (!data.organizer?.trim()) {
    errors.organizer = "Nama penyelenggara wajib diisi";
  }

  if (!data.registrationUrl?.trim()) {
    errors.registrationUrl = "URL registrasi wajib diisi";
  } else if (!validateURL(data.registrationUrl)) {
    errors.registrationUrl = "URL registrasi harus format URL yang valid";
  }

  if (!data.coverImage?.trim()) {
    errors.coverImage = "Cover image wajib diisi";
  }

  if (!data.category) {
    errors.category = "Kategori event wajib dipilih";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
