// Presentational project detail page — rendered by app/routes/project.$slug.tsx;
// data is fetched in the route loader.

import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Calendar, ExternalLink, Globe, Tag, User } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ProjectActionsClient } from "@/components/project/project-actions-client";
import { ProjectEditClient } from "@/components/project/project-edit-client";
import { ProjectViewTracker } from "@/components/project/project-view-tracker";
import { ShareButton } from "@/components/project/share-button";
import { PageBreadcrumbs } from "@/components/seo/page-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CommentSection } from "@/components/ui/comment-section";
import { Footer } from "@/components/ui/footer";
import { ScrollReveal } from "@/components/ui/motion-wrapper";
import { Navbar } from "@/components/ui/navbar";
import { ProjectImageCarousel } from "@/components/ui/project-image-carousel";
import { ProminentLikeButton } from "@/components/ui/prominent-like-button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { UserDisplayName } from "@/components/ui/user-display-name";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { getComments } from "@/lib/actions/comments";
import type { getCategories } from "@/lib/categories";
import type { ProjectDetail } from "@/lib/server/project-public";

const CRLF = /\r\n/gu;
const LONE_CR = /\r/gu;
const PARAGRAPH_BREAK = /\n\n+/u;
const BULLET_LINE = /^[\s]*[•\-*]\s/u;
const BULLET_ITEM = /^[\s]*[•\-*]\s*(?<item>.*)$/u;

/**
 * Returns a function that turns text into a React key unique within one
 * render, numbering repeats ("a", "a#1", ...). Description text is static, so
 * keys stay stable across renders without relying on array indexes.
 */
function createKeyer(prefix: string): (text: string) => string {
  const seen = new Map<string, number>();
  return (text) => {
    const count = seen.get(text) ?? 0;
    seen.set(text, count + 1);
    return count === 0 ? `${prefix}${text}` : `${prefix}${text}#${count}`;
  };
}

function renderBulletParagraph(
  lines: string[],
  paragraphKey: string
): ReactNode {
  // Check if paragraph contains bullet points
  const [firstLine] = lines;
  const isHeader = Boolean(firstLine) && !BULLET_LINE.test(firstLine);
  const contentLines = isHeader ? lines.slice(1) : lines;
  const contentNodes: ReactNode[] = [];
  const keyFor = createKeyer(`${paragraphKey}-`);
  let bulletItems: ReactNode[] = [];
  let bulletListKey = "";

  const flushBulletItems = () => {
    if (bulletItems.length === 0) {
      return;
    }

    contentNodes.push(
      <ul className="mb-4 list-disc space-y-1 pl-5" key={bulletListKey}>
        {bulletItems}
      </ul>
    );
    bulletItems = [];
  };

  for (const line of contentLines) {
    const bulletItem = line.match(BULLET_ITEM)?.groups?.item;

    if (bulletItem !== undefined) {
      if (bulletItems.length === 0) {
        bulletListKey = keyFor(`list-${line}`);
      }

      bulletItems.push(<li key={keyFor(`bullet-${line}`)}>{bulletItem}</li>);
      continue;
    }

    flushBulletItems();

    if (line.trim()) {
      contentNodes.push(
        <p className="mb-4" key={keyFor(`line-${line}`)}>
          {line}
        </p>
      );
    }
  }

  flushBulletItems();

  return (
    <div key={paragraphKey}>
      {isHeader ? <p className="mt-4 mb-2 font-semibold">{firstLine}</p> : null}
      {contentNodes}
    </div>
  );
}

/**
 * Render plain text description with proper line breaks and bullet points.
 */
function renderDescription(text: string): ReactNode {
  if (!text) {
    return null;
  }

  // Normalize Windows line endings (CRLF) to Unix (LF)
  const normalized = text.replace(CRLF, "\n").replace(LONE_CR, "\n");

  // Split by double newlines for paragraphs, single newlines for line breaks
  const paragraphs = normalized.split(PARAGRAPH_BREAK);
  const paragraphKeyFor = createKeyer("para-");

  return paragraphs.map((paragraph) => {
    const paragraphKey = paragraphKeyFor(paragraph);
    const lines = paragraph.split("\n");
    const hasBullets = lines.some((line) => BULLET_LINE.test(line));

    if (hasBullets) {
      return renderBulletParagraph(lines, paragraphKey);
    }

    const lineKeyFor = createKeyer(`${paragraphKey}-line-`);
    return (
      <p className="mb-4" key={paragraphKey}>
        {lines.map((line, lineIndex) => (
          <span key={lineKeyFor(line)}>
            {line}
            {lineIndex < lines.length - 1 ? <br /> : null}
          </span>
        ))}
      </p>
    );
  });
}

type ProjectData = ProjectDetail;
type Categories = Awaited<ReturnType<typeof getCategories>>;
type InitialComments = Awaited<ReturnType<typeof getComments>>["comments"];

export interface ProjectDetailsData {
  /** Only loaded for the owner (the edit form); empty otherwise. */
  categories: Categories;
  initialComments: InitialComments;
  /** Whether the signed-in viewer has liked the project. */
  isLiked: boolean;
  isOwner: boolean;
  ownerImageKeys: string[];
  project: ProjectData;
  slug: string;
}

export default function ProjectDetailsPage({
  data,
}: {
  data: ProjectDetailsData;
}) {
  const {
    slug,
    project,
    categories,
    initialComments,
    isLiked,
    isOwner,
    ownerImageKeys,
  } = data;
  const currentUser = useCurrentUser();
  const { t, i18n } = useTranslation("common");
  const locale = i18n.resolvedLanguage ?? i18n.language;
  // Loader data is deserialized at runtime; treat these fields as optional so
  // the fallbacks below stay even though the declared type is stricter.
  const loaded: Partial<
    Pick<ProjectData, "description" | "imageUrls" | "tags">
  > = project;
  return (
    <div className="bg-grid-pattern relative min-h-svh">
      {/* Background Gradient Overlay */}
      <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />

      <Navbar showNavigation={true} />
      <ProjectViewTracker slug={slug} />

      {/* Content Container */}
      <main
        className="relative mx-auto max-w-6xl px-4 pt-24 pb-8 outline-none sm:px-6 lg:px-8"
        id="main-content"
        tabIndex={-1}
      >
        <PageBreadcrumbs
          items={[
            { name: t("breadcrumbs.home"), href: "/" },
            { name: t("breadcrumbs.projects"), href: "/project/list" },
            { name: project.title, href: `/project/${project.slug}` },
          ]}
        />
        {/* min-w-0 on both columns: a grid item defaults to min-width:auto, so
            one long unbreakable string (the live URL) widened the page on phones. */}
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Content */}
          <div className="min-w-0 space-y-8 lg:col-span-2">
            {/* Project Image Carousel */}
            <ScrollReveal duration={0.36}>
              <ProjectImageCarousel
                alt={project.title}
                className="w-full"
                images={
                  loaded.imageUrls || (project.image ? [project.image] : [])
                }
              />
            </ScrollReveal>

            {/* Project Info */}
            <ScrollReveal className="space-y-6" delay={0.08} duration={0.32}>
              {/* Header Info */}
              <div className="flex items-center gap-2">
                <span className="bg-primary/10 text-primary rounded-full px-2 py-1 text-xs">
                  {project.category}
                </span>
                <span className="text-muted-foreground flex items-center gap-1 text-sm">
                  <Calendar className="h-3 w-3" />
                  {project.createdAt ? (
                    <time dateTime={new Date(project.createdAt).toISOString()}>
                      {new Date(project.createdAt).toLocaleDateString(locale, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  ) : (
                    "—"
                  )}
                </span>
              </div>

              {/* Favicon + Title + Tagline with Like Button */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-1 items-start gap-3">
                  <div className="flex-shrink-0">
                    <Image
                      alt="Project favicon"
                      className="h-12 w-12 rounded-lg object-contain"
                      height={48}
                      onError={(e) => {
                        if (
                          e.currentTarget.src !==
                          `${window.location.origin}/default-favicon.svg`
                        ) {
                          e.currentTarget.src = "/default-favicon.svg";
                        }
                      }}
                      src={project.faviconUrl || "/default-favicon.svg"}
                      width={48}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h1 className="text-foreground mb-1 text-3xl leading-tight font-bold tracking-tight text-balance">
                      {project.title}
                    </h1>
                    {project.tagline ? (
                      <p className="text-muted-foreground text-lg leading-relaxed">
                        {project.tagline}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Like Button - Client Component */}
                <div className="flex-shrink-0 self-start">
                  <ProminentLikeButton
                    initialIsLiked={isLiked}
                    initialLikes={project.likes}
                    isLoggedIn={!!currentUser}
                    key={project.slug}
                    projectId={project.slug}
                  />
                </div>
              </div>

              {/* Description */}
              <Card>
                <CardContent>
                  <div className="prose prose-neutral dark:prose-invert max-w-none">
                    <div className="text-muted-foreground max-w-prose text-base leading-relaxed text-pretty wrap-break-word *:first:mt-0 *:last:mb-0">
                      {renderDescription(loaded.description ?? "")}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tech Stack Tags */}
              {loaded.tags && loaded.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {loaded.tags.map((tag: string) => (
                    <Badge key={tag} variant="secondary">
                      <Tag />
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Project URL */}
              {project.url ? (
                <Card className="py-4">
                  <CardContent className="px-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <Globe className="text-muted-foreground h-5 w-5 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium">Live Project</p>
                          <p className="text-muted-foreground truncate text-sm">
                            {project.url}
                          </p>
                        </div>
                      </div>
                      <Button
                        asChild
                        className="shrink-0"
                        size="sm"
                        variant="outline"
                      >
                        <a
                          href={project.url}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          <ExternalLink className="h-4 w-4" />
                          Visit Site
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : null}

              {/* Edit Mode - Client Component */}
              {isOwner ? (
                <ProjectEditClient
                  categories={categories}
                  isOwner={isOwner}
                  project={{
                    title: project.title,
                    description: loaded.description ?? "",
                    tagline: project.tagline,
                    categoryRaw: project.categoryRaw,
                    url: project.url,
                    imageUrls: project.imageUrls,
                    image: project.image,
                    imageKeys: ownerImageKeys,
                    tags: project.tags,
                    faviconUrl: project.faviconUrl,
                  }}
                  projectSlug={slug}
                />
              ) : null}
            </ScrollReveal>

            {/* Comments Section - Unified Component */}
            <ScrollReveal delay={0.12} duration={0.32}>
              <CommentSection
                allowGuest={true}
                currentUser={
                  currentUser?.id
                    ? {
                        id: currentUser.id,
                        name: currentUser.name,
                        avatar: currentUser.avatar,
                      }
                    : null
                }
                entityId={String(project.id)}
                entityType="project"
                initialComments={initialComments}
                isLoggedIn={!!currentUser}
                key={String(project.id)}
              />
            </ScrollReveal>
          </div>

          {/* Sidebar */}
          <div className="min-w-0 space-y-6">
            {/* Author Card - Static */}
            <ScrollReveal delay={0.1} duration={0.32}>
              <Card>
                <CardContent className="p-6">
                  <div className="space-y-4 text-center">
                    <div className="flex justify-center">
                      <UserAvatar
                        className="border-background h-24 w-24 border-4 shadow-xl"
                        size="lg"
                        user={{
                          name: project.author.name,
                          username: project.author.username,
                          avatar: project.author.avatar,
                        }}
                      />
                    </div>
                    <div>
                      <h3 className="font-semibold">
                        <UserDisplayName
                          name={project.author.name}
                          role={project.author.role}
                        />
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        {project.author.bio}
                      </p>
                      <p className="text-muted-foreground mt-1 flex items-center justify-center gap-1 text-xs">
                        <User className="h-3 w-3" />
                        {project.author.location}
                      </p>
                    </div>
                    <Button
                      asChild
                      className="w-full bg-transparent"
                      variant="outline"
                    >
                      <Link
                        params={{ username: project.author.username }}
                        to="/$username"
                      >
                        View Profile
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </ScrollReveal>

            {/* Project Stats - Static */}
            <ScrollReveal delay={0.16} duration={0.32}>
              <Card>
                <CardContent className="p-6">
                  <h3 className="mb-4 font-semibold">Project Stats</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Total Views</span>
                      <span className="font-medium">
                        {project.views.toLocaleString(locale)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        Unique Visitors
                      </span>
                      <span className="font-medium">
                        {project.uniqueViews.toLocaleString(locale)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        Today's Views
                      </span>
                      <span className="font-medium">{project.todayViews}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Likes</span>
                      <span className="font-medium">{project.likes}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Comments</span>
                      <span className="font-medium">
                        {initialComments.length}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </ScrollReveal>

            {/* Project Actions - Client Component (Owner only) */}
            {isOwner ? (
              <ScrollReveal delay={0.22} duration={0.32}>
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <ProjectActionsClient
                        projectSlug={slug}
                        projectTitle={project.title}
                      />
                    </div>
                  </CardContent>
                </Card>
              </ScrollReveal>
            ) : null}

            {/* Share Button - Client Component */}
            <ScrollReveal delay={isOwner ? 0.28 : 0.22} duration={0.32}>
              <Card>
                <CardContent className="p-6">
                  <ShareButton
                    projectSlug={project.slug}
                    projectTitle={project.title}
                  />
                </CardContent>
              </Card>
            </ScrollReveal>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
