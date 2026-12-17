import { createFileRoute } from "@tanstack/react-router";
import type { GitHubImportErrorCode } from "@/lib/github-import";
import { githubApiHeaders, githubImportErrorCode } from "@/lib/github-import";
import { mutationBlockReason } from "@/lib/server/account-status";
import { getServerSession } from "@/lib/server/auth";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { getServerRuntimeSecrets } from "@/lib/server/runtime-secrets";

const IMPORT_ERROR_STATUS: Record<GitHubImportErrorCode, number> = {
  notFound: 404,
  rateLimited: 429,
  invalidUrl: 400,
  failed: 502,
};

function importError(code: GitHubImportErrorCode, error: string): Response {
  return Response.json({ error, code }, { status: IMPORT_ERROR_STATUS[code] });
}

interface GitHubRepo {
  description: string | null;
  full_name: string;
  homepage: string | null;
  html_url: string;
  name: string;
  owner?: {
    login?: string | null;
  } | null;
  private?: boolean;
}

const LEADING_SLASHES_OR_GIT_SUFFIX = /^\/+|\.git$/gu;
const MD_CODE_BLOCK = /```[\s\S]*?```/gu;
const MD_IMAGE = /!\[[^\]]*\]\([^)]*\)/gu;
const MD_LINK = /\[(?<text>[^\]]+)\]\((?<href>[^)]+)\)/gu;
const HTML_TAG = /<[^>]+>/gu;
const LINE_BREAK = /\r?\n/u;
const MD_HEADING_PREFIX = /^\s*#+\s*/u;
const BADGE_LINE = /shields\.io|badge|ci|build status/iu;
const PARAGRAPH_BREAK = /\n\s*\n+/u;
const WHITESPACE_RUN = /\s+/gu;
const BOILERPLATE_SECTION = /^license\b|^changelog\b|^installation\b/iu;
const SEPARATOR_RUN = /[-_]+/gu;

// GitHub's own naming rules; anything else (e.g. "..") could steer the
// token-authenticated API call to a different endpoint.
const GITHUB_OWNER = /^[A-Za-z0-9-]{1,39}$/u;
const GITHUB_REPO = /^[A-Za-z0-9._-]{1,100}$/u;

function toRepoRef(parts: string[]): { owner: string; repo: string } | null {
  const [owner, repo] = parts;
  if (
    !(owner && repo && GITHUB_OWNER.test(owner) && GITHUB_REPO.test(repo)) ||
    repo === "." ||
    repo === ".."
  ) {
    return null;
  }
  return { owner, repo };
}

function parseRepoUrl(input: string): { owner: string; repo: string } | null {
  if (!input) {
    return null;
  }
  let s = input.trim();
  if (s.startsWith("git@github.com:")) {
    s = s.replace("git@github.com:", "");
  }
  if (s.startsWith("http")) {
    let u: URL;
    try {
      u = new URL(s);
    } catch {
      return null;
    }
    if (u.hostname !== "github.com" && u.hostname !== "www.github.com") {
      return null;
    }
    return toRepoRef(
      u.pathname
        .replace(LEADING_SLASHES_OR_GIT_SUFFIX, "")
        .split("/")
        .filter(Boolean)
    );
  }
  const parts = s
    .replace(LEADING_SLASHES_OR_GIT_SUFFIX, "")
    .split("/")
    .filter(Boolean);
  return parts.length === 2 ? toRepoRef(parts) : null;
}

function normalizeText(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function buildOgImage(owner: string, repo: string): string {
  return `https://opengraph.githubassets.com/1/${owner}/${repo}`;
}

function getDomainFromUrl(url?: string | null): string | null {
  if (!url) {
    return null;
  }
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return u.hostname;
  } catch {
    return null;
  }
}

async function fetchReadmeSummary(
  owner: string,
  repo: string,
  headers: Record<string, string>
): Promise<{
  description?: string;
  tagline?: string;
}> {
  try {
    const readmeRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/readme`,
      {
        headers: {
          ...headers,
          Accept: "application/vnd.github.v3.raw",
        },
      }
    );
    if (!readmeRes.ok) {
      return {};
    }
    const md = await readmeRes.text();

    let txt = md.replace(MD_CODE_BLOCK, " ");
    txt = txt.replace(MD_IMAGE, " ");
    txt = txt.replace(MD_LINK, "$<text>");
    txt = txt.replace(HTML_TAG, " ");
    const lines = txt
      .split(LINE_BREAK)
      .map((l) => l.replace(MD_HEADING_PREFIX, "").trim())
      .filter((l) => l && !BADGE_LINE.test(l));
    const paragraphs = lines
      .join("\n")
      .split(PARAGRAPH_BREAK)
      .map((p) => p.trim());

    let best = "";
    for (const p of paragraphs) {
      const plain = p.replace(WHITESPACE_RUN, " ").trim();
      if (plain.length < 60) {
        continue;
      }
      if (BOILERPLATE_SECTION.test(plain)) {
        continue;
      }
      best = plain;
      break;
    }
    if (!best) {
      return {};
    }

    const description = best.slice(0, 1600);
    const sentenceEnd =
      description.indexOf(".") === -1
        ? Math.min(100, description.length)
        : description.indexOf(".") + 1;
    const tagline = description.slice(0, sentenceEnd).trim();
    return { description, tagline };
  } catch {
    return {};
  }
}

export const Route = createFileRoute("/api/github-import")({
  server: {
    handlers: {
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: One route handles fetch + normalization for a single import contract.
      POST: async ({ request }) => {
        try {
          const session = await getServerSession();
          if (!session?.user) {
            return Response.json(
              { error: "You must be logged in" },
              { status: 401 }
            );
          }

          const blocked = await mutationBlockReason(session.user.id);
          if (blocked) {
            return Response.json({ error: blocked }, { status: 403 });
          }

          const allowed = await consumeRateLimit(
            `github-import:${session.user.id}`,
            20,
            60 * 60 * 1000
          );
          if (!allowed) {
            return importError(
              "rateLimited",
              "Too many import requests. Try again later."
            );
          }

          let repoUrl: unknown;
          try {
            ({ repoUrl } = await request.json());
          } catch {
            return Response.json(
              { error: "Invalid request body" },
              { status: 400 }
            );
          }
          const parsed = parseRepoUrl(String(repoUrl || ""));
          if (!parsed) {
            return importError("invalidUrl", "Invalid GitHub repository URL");
          }

          const { owner, repo } = parsed;
          const headers = githubApiHeaders(
            getServerRuntimeSecrets().githubToken
          );

          const repoRes = await fetch(
            `https://api.github.com/repos/${owner}/${repo}`,
            { headers }
          );
          if (!repoRes.ok) {
            const code = githubImportErrorCode(repoRes.status, repoRes.headers);
            return importError(
              code,
              code === "notFound"
                ? "Repository not found"
                : "Failed to fetch repository"
            );
          }
          const repoData = (await repoRes.json()) as GitHubRepo;
          // A configured token may read private repos; never expose them through import.
          if (repoData.private) {
            return importError("notFound", "Repository not found");
          }

          const [topicsRes, langsRes, readmeSummary] = await Promise.all([
            fetch(`https://api.github.com/repos/${owner}/${repo}/topics`, {
              headers: { ...headers, Accept: "application/vnd.github+json" },
            }),
            fetch(`https://api.github.com/repos/${owner}/${repo}/languages`, {
              headers,
            }),
            fetchReadmeSummary(owner, repo, headers),
          ]);
          const topicsJson = topicsRes.ok
            ? await topicsRes.json()
            : { names: [] as string[] };
          const topics: string[] = Array.isArray(topicsJson.names)
            ? topicsJson.names
            : [];

          const langsJson = langsRes.ok
            ? await langsRes.json()
            : ({} as Record<string, number>);
          const languages = Object.keys(langsJson || {});

          const title =
            normalizeText(repoData.name).replace(SEPARATOR_RUN, " ") || repo;
          const repoDescription = normalizeText(repoData.description);
          const description = (
            normalizeText(readmeSummary.description) ||
            repoDescription ||
            title
          ).slice(0, 1600);
          const tagline = (
            normalizeText(readmeSummary.tagline) ||
            repoDescription ||
            title
          ).slice(0, 120);
          const website_url = normalizeText(repoData.homepage);
          const preview_image_url = buildOgImage(owner, repo);
          const image_url = preview_image_url;
          const domain = getDomainFromUrl(website_url) || "github.com";
          const favicon_url = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;

          const tagSet = new Set<string>();
          for (const t of topics) {
            if (t) {
              tagSet.add(String(t).toLowerCase());
            }
          }
          for (const l of languages) {
            if (l) {
              tagSet.add(String(l).toLowerCase());
            }
          }
          const normalized = Array.from(
            new Set(
              Array.from(tagSet)
                .map((t) => {
                  if (t === "js") {
                    return "javascript";
                  }
                  if (t === "ts") {
                    return "typescript";
                  }
                  if (t === "node") {
                    return "nodejs";
                  }
                  if (t === "next") {
                    return "next.js";
                  }
                  return t;
                })
                .filter(Boolean)
            )
          );

          const repoMetadata = {
            name: normalizeText(repoData.name) || repo,
            full_name: normalizeText(repoData.full_name) || `${owner}/${repo}`,
            html_url:
              normalizeText(repoData.html_url) ||
              `https://github.com/${owner}/${repo}`,
            owner: normalizeText(repoData.owner?.login) || owner,
          };

          return Response.json({
            title,
            tagline,
            description,
            website_url,
            preview_image_url,
            image_url,
            favicon_url,
            tags: normalized,
            repo: repoMetadata,
          });
        } catch (error) {
          console.error("GitHub import error:", error);
          return importError("failed", "Failed to fetch repository");
        }
      },
    },
  },
});
