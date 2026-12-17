import { createFileRoute } from "@tanstack/react-router";
import {
  cleanDescription,
  extractYouTubeVideoId,
  generateYouTubeUrl,
  isValidVideoId,
} from "@/lib/youtube-utils";

interface YouTubeOEmbedResponse {
  author_name: string;
  author_url: string;
  height: number;
  html: string;
  provider_name: string;
  provider_url: string;
  thumbnail_height: number;
  thumbnail_url: string;
  thumbnail_width: number;
  title: string;
  type: string;
  version: string;
  width: number;
}

interface VideoMetadata {
  channelTitle: string;
  description: string;
  publishedAt: string;
  thumbnail: string;
  title: string;
  url: string;
  videoId: string;
  views: number;
}

const VIEW_PATTERNS = [
  /"viewCount":\s*"(?<value>\d+)"/u,
  /"viewCount":\{"videoViewCountRenderer":\{"viewCount":\{"simpleText":"(?<value>[\d,]+)/u,
  /"videoViewCountRenderer":\{"viewCount":\{"simpleText":"(?<value>[\d,]+)/u,
  /viewCount":\{"runs":\[\{"text":"(?<value>[\d,]+)/u,
  /views":\{"runs":\[\{"text":"(?<value>[\d,]+)/u,
  /shortViewCount":\{"simpleText":"(?<value>[\d,]+)/u,
  /"shortViewCount":\{"accessibility":\{"accessibilityData":\{"label":"(?<value>[\d,]+)/u,
  /<meta itemprop="interactionCount" content="(?<value>\d+)"/u,
];

const PUBLISH_PATTERNS = [
  /"publishDate":"(?<value>[^"]+)"/u,
  /"dateText":\{"simpleText":"(?<value>[^"]+)"\}/u,
  /"publishedTimeText":\{"simpleText":"(?<value>[^"]+)"\}/u,
  /uploadDate":"(?<value>[^"]+)"/u,
  /<meta itemprop="uploadDate" content="(?<value>[^"]+)"/u,
  /<meta itemprop="datePublished" content="(?<value>[^"]+)"/u,
  /"videoDetails":\{[^}]*"publishDate":"(?<value>[^"]+)"/u,
  /rel="canonical" href="[^"]*"[^>]*data-published="(?<value>[^"]+)"/u,
];

const DESCRIPTION_PATTERN = /"description":\{"simpleText":"(?<value>[^"]+)"\}/u;
const META_DESCRIPTION_PATTERN =
  /<meta name="description" content="(?<value>[^"]+)"/u;
const VIEW_SEPARATORS = /[,\s]/gu;
const ESCAPED_NEWLINE = /\\n/gu;
const ESCAPED_QUOTE = /\\"/gu;
const ESCAPED_UNICODE = /\\u(?<code>[0-9a-fA-F]{4})/gu;

const SCRAPE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.5",
  "Accept-Encoding": "gzip, deflate, br",
  DNT: "1",
  Connection: "keep-alive",
  "Upgrade-Insecure-Requests": "1",
};

function matchValue(html: string, pattern: RegExp): string | undefined {
  return html.match(pattern)?.groups?.value;
}

function logPatternDebug(
  html: string,
  patterns: RegExp[],
  label: string
): void {
  for (const [i, pattern] of patterns.slice(0, 3).entries()) {
    console.log(
      `[YouTube Debug] ${label} ${i + 1}: ${pattern.source} - Match: ${matchValue(html, pattern) ?? "none"}`
    );
  }
}

function scrapeViews(html: string, videoId: string): number {
  for (const pattern of VIEW_PATTERNS) {
    const value = matchValue(html, pattern);
    if (value) {
      const parsedViews = Number.parseInt(
        value.replace(VIEW_SEPARATORS, ""),
        10
      );
      if (!Number.isNaN(parsedViews) && parsedViews > 0) {
        console.log(
          `[YouTube Debug] Views found using pattern: ${pattern.source}, value: ${parsedViews}`
        );
        return parsedViews;
      }
    }
  }

  console.warn(
    `[YouTube Debug] No views found for video ${videoId}. HTML length: ${html.length}`
  );
  logPatternDebug(html, VIEW_PATTERNS, "Pattern");
  return 0;
}

function scrapePublishedAt(html: string, videoId: string): string {
  for (const pattern of PUBLISH_PATTERNS) {
    const value = matchValue(html, pattern);
    if (value) {
      console.log(
        `[YouTube Debug] Publish date found using pattern: ${pattern.source}, value: ${value}`
      );
      return value;
    }
  }

  console.warn(`[YouTube Debug] No publish date found for video ${videoId}`);
  logPatternDebug(html, PUBLISH_PATTERNS, "Publish pattern");
  return "";
}

function scrapeDescription(html: string): string {
  const rawDescription = html.match(DESCRIPTION_PATTERN)?.groups?.value;
  if (rawDescription) {
    const description = rawDescription
      .replace(ESCAPED_NEWLINE, "\n")
      .replace(ESCAPED_QUOTE, '"')
      .replace(ESCAPED_UNICODE, (_match, code: string) =>
        String.fromCharCode(Number.parseInt(code, 16))
      );
    if (description) {
      return description;
    }
  }

  return html.match(META_DESCRIPTION_PATTERN)?.groups?.value ?? "";
}

async function fetchOEmbed(
  watchUrl: string
): Promise<YouTubeOEmbedResponse | null> {
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
  try {
    const oembedResponse = await fetch(oembedUrl);
    if (!oembedResponse.ok) {
      return null;
    }
    return (await oembedResponse.json()) as YouTubeOEmbedResponse;
  } catch {
    return null;
  }
}

async function fetchYouTubeMetadata(url: string): Promise<Response> {
  if (!url) {
    return Response.json(
      { error: "URL YouTube diperlukan cuy!" },
      { status: 400 }
    );
  }

  const videoId = extractYouTubeVideoId(url);
  if (!(videoId && isValidVideoId(videoId))) {
    return Response.json(
      { error: "URL YouTube tidak valid. Pastiin format yang benar ya!" },
      { status: 400 }
    );
  }

  const watchUrl = generateYouTubeUrl(videoId);

  const oembedData = await fetchOEmbed(watchUrl);
  if (!oembedData) {
    return Response.json(
      {
        error:
          "Video tidak dapat diakses. Mungkin private atau tidak tersedia.",
      },
      { status: 404 }
    );
  }

  let views = 0;
  let publishedAt = "";
  let description = "";

  try {
    const watchResponse = await fetch(watchUrl, { headers: SCRAPE_HEADERS });

    if (watchResponse.ok) {
      const html = await watchResponse.text();
      views = scrapeViews(html, videoId);
      publishedAt = scrapePublishedAt(html, videoId);
      description = scrapeDescription(html);
    }
  } catch (error) {
    console.warn("Could not scrape additional data:", error);
  }

  const videoData: VideoMetadata = {
    title: oembedData.title,
    description: cleanDescription(
      description || `Video by ${oembedData.author_name}`,
      300
    ),
    thumbnail: oembedData.thumbnail_url.replace("hqdefault", "maxresdefault"),
    views,
    publishedAt: publishedAt || "Date not available",
    channelTitle: oembedData.author_name,
    videoId,
    url: watchUrl,
  };

  return Response.json(videoData);
}

export const Route = createFileRoute("/api/youtube")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { url } = await request.json();
          return fetchYouTubeMetadata(url);
        } catch (error) {
          console.error("YouTube API Error:", error);
          return Response.json(
            {
              error:
                "Terjadi error saat mengambil data video. Coba lagi ya cuy!",
            },
            { status: 500 }
          );
        }
      },

      GET: ({ request }) => {
        const { searchParams } = new URL(request.url);
        const url = searchParams.get("url");

        if (!url) {
          return Response.json(
            {
              error:
                'Parameter "url" diperlukan. Contoh: /api/youtube?url=https://youtube.com/watch?v=VIDEO_ID',
            },
            { status: 400 }
          );
        }

        try {
          return fetchYouTubeMetadata(url);
        } catch (error) {
          console.error("YouTube API Error:", error);
          return Response.json(
            {
              error:
                "Terjadi error saat mengambil data video. Coba lagi ya cuy!",
            },
            { status: 500 }
          );
        }
      },
    },
  },
});
