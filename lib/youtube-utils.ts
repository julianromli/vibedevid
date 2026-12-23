const FALLBACK_VIDEO_ID_PATTERNS = [
  /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)(?<id>[a-zA-Z0-9_-]{11})/u,
  /[&?]v=(?<id>[a-zA-Z0-9_-]{11})/u,
];
const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/u;

/**
 * Extract YouTube video ID from berbagai format URL
 * Support: watch, youtu.be, shorts, embed, dll
 */
export function extractYouTubeVideoId(url: string): string | null {
  if (!url) {
    return null;
  }

  try {
    const urlObj = new URL(url.trim());

    // Standard watch URL: https://www.youtube.com/watch?v=VIDEO_ID
    if (
      urlObj.hostname.includes("youtube.com") &&
      urlObj.pathname === "/watch"
    ) {
      return urlObj.searchParams.get("v");
    }

    // Short URL: https://youtu.be/VIDEO_ID
    if (urlObj.hostname === "youtu.be") {
      return urlObj.pathname.slice(1); // Remove leading slash
    }

    // Shorts: https://www.youtube.com/shorts/VIDEO_ID
    if (
      urlObj.hostname.includes("youtube.com") &&
      urlObj.pathname.startsWith("/shorts/")
    ) {
      return urlObj.pathname.split("/shorts/")[1];
    }

    // Embed: https://www.youtube.com/embed/VIDEO_ID
    if (
      urlObj.hostname.includes("youtube.com") &&
      urlObj.pathname.startsWith("/embed/")
    ) {
      return urlObj.pathname.split("/embed/")[1];
    }

    // Live URL: https://www.youtube.com/live/VIDEO_ID
    if (
      urlObj.hostname.includes("youtube.com") &&
      urlObj.pathname.startsWith("/live/")
    ) {
      return urlObj.pathname.split("/live/")[1];
    }

    return null;
  } catch {
    // Fallback regex untuk catch edge cases
    for (const pattern of FALLBACK_VIDEO_ID_PATTERNS) {
      const match = url.match(pattern);
      if (match) {
        return match.groups?.id ?? null;
      }
    }

    return null;
  }
}

/**
 * Validate YouTube video ID format
 */
export function isValidVideoId(videoId: string): boolean {
  return VIDEO_ID_PATTERN.test(videoId);
}

/**
 * Generate YouTube URL dari video ID
 */
export function generateYouTubeUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

/**
 * Clean dan truncate description untuk preview
 */
export function cleanDescription(description: string, maxLength = 200): string {
  if (!description) {
    return "";
  }

  // Remove excessive whitespace dan newlines
  const cleaned = description.replace(/\s+/gu, " ").trim();

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  // Truncate at word boundary
  const truncated = cleaned.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(" ");

  return lastSpace > maxLength * 0.8
    ? `${truncated.slice(0, lastSpace)}...`
    : `${truncated}...`;
}
