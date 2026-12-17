// Presentational project detail page — rendered by app/routes/project.$slug.tsx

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

/**
 * Render plain text description with proper line breaks and bullet points.
 */
function renderDescription(text: string): ReactNode {
  if (!text) {
    return null;
  }

  // Normalize Windows line endings (CRLF) to Unix (LF)
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // Split by double newlines for paragraphs, single newlines for line breaks
  const paragraphs = normalized.split(/\n\n+/);

  return paragraphs.map((paragraph, paragraphIndex) => {
    const lines = paragraph.split("\n");
    const hasBullets = lines.some((line) => /^[\s]*[•\-*]\s/.test(line));

    if (hasBullets) {
      // Check if paragraph contains bullet points
      const firstLine = lines[0];
      const isHeader = firstLine && !/^[\s]*[•\-*]\s/.test(firstLine);
      const contentLines = isHeader ? lines.slice(1) : lines;
      const contentNodes: ReactNode[] = [];
      let bulletItems: ReactNode[] = [];
      let bulletListStartIndex = 0;

      const flushBulletItems = () => {
        if (bulletItems.length === 0) {
          return;
        }

        contentNodes.push(
          <ul
            className="mb-4 list-disc space-y-1 pl-5"
            key={`para-${paragraphIndex}-list-${bulletListStartIndex}`}
          >
            {bulletItems}
          </ul>
        );
        bulletItems = [];
      };

      contentLines.forEach((line, lineIndex) => {
        const bulletMatch = line.match(/^[\s]*[•\-*]\s*(.*)$/);

        if (bulletMatch) {
          if (bulletItems.length === 0) {
            bulletListStartIndex = lineIndex;
          }

          bulletItems.push(
            <li
              key={`para-${paragraphIndex}-bullet-${lineIndex}-${bulletMatch[1]}`}
            >
              {bulletMatch[1]}
            </li>
          );
          return;
        }

        flushBulletItems();

        if (line.trim()) {
          contentNodes.push(
            <p
              className="mb-4"
              key={`para-${paragraphIndex}-line-${lineIndex}-${line}`}
            >
              {line}
            </p>
          );
        }
      });

      flushBulletItems();

      return (
        <div key={`para-${paragraphIndex}-${paragraph}`}>
          {isHeader && <p className="mt-4 mb-2 font-semibold">{firstLine}</p>}
          {contentNodes}
        </div>
      );
    }

    return (
      <p className="mb-4" key={`para-${paragraphIndex}-${paragraph}`}>
        {lines.map((line, lineIndex) => (
          <span key={`para-${paragraphIndex}-line-${lineIndex}-${line}`}>
            {line}
            {lineIndex < lines.length - 1 && <br />}
          </span>
        ))}
      </p>
    );
  });
}

import type { getComments } from "@/lib/actions/comments";
import type { getCategories } from "@/lib/categories";
// Presentational component — data is fetched in the route loader (app/routes/project.$slug.tsx)
import type { getCurrentUser } from "@/lib/server/auth";
import type { ProjectDetail } from "@/lib/server/project-public";

type ProjectData = ProjectDetail;
type CurrentUser = Awaited<ReturnType<typeof getCurrentUser>>;
type Categories = Awaited<ReturnType<typeof getCategories>>;
type InitialComments = Awaited<ReturnType<typeof getComments>>["comments"];

export interface ProjectDetailsData {
  categories: Categories;
  currentUser: CurrentUser;
  initialComments: InitialComments;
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
    currentUser,
    categories,
    initialComments,
    isOwner,
    ownerImageKeys,
  } = data;
  const { t, i18n } = useTranslation("common");
  return (
    <div className="bg-grid-pattern relative min-h-screen">
      {/* Background Gradient Overlay */}
      <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />

      <Navbar
        isLoggedIn={!!currentUser}
        showNavigation={true}
        user={currentUser || undefined}
      />
      <ProjectViewTracker slug={slug} />

      {/* Content Container */}
      <div className="relative mx-auto max-w-6xl px-4 pt-24 pb-8 sm:px-6 lg:px-8">
        <PageBreadcrumbs
          items={[
            { name: t("breadcrumbs.home"), href: "/" },
            { name: t("breadcrumbs.projects"), href: "/project/list" },
            { name: project.title, href: `/project/${project.slug}` },
          ]}
        />
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Content */}
          <div className="space-y-8 lg:col-span-2">
            {/* Project Image Carousel */}
            <ScrollReveal duration={0.36}>
              <ProjectImageCarousel
                alt={project.title}
                className="w-full"
                images={
                  project.imageUrls || (project.image ? [project.image] : [])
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
                      {new Date(project.createdAt).toLocaleDateString(
                        i18n.resolvedLanguage ?? i18n.language,
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        }
                      )}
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
                    {project.tagline && (
                      <p className="text-muted-foreground text-lg leading-relaxed">
                        {project.tagline}
                      </p>
                    )}
                  </div>
                </div>

                {/* Like Button - Client Component */}
                <div className="flex-shrink-0 self-start">
                  <ProminentLikeButton
                    initialLikes={project.likes}
                    isLoggedIn={!!currentUser}
                    projectId={project.slug}
                  />
                </div>
              </div>

              {/* Description */}
              <Card>
                <CardContent>
                  <div className="prose prose-neutral dark:prose-invert max-w-none">
                    <div className="text-muted-foreground max-w-prose text-base leading-relaxed text-pretty *:first:mt-0 *:last:mb-0">
                      {renderDescription(project.description ?? "")}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tech Stack Tags */}
              {project.tags && project.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {project.tags.map((tag: string) => (
                    <Badge key={tag} variant="secondary">
                      <Tag />
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Project URL */}
              {project.url && (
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
              )}

              {/* Edit Mode - Client Component */}
              {isOwner && (
                <ProjectEditClient
                  categories={categories}
                  isOwner={isOwner}
                  project={{
                    title: project.title,
                    description: project.description ?? "",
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
              )}
            </ScrollReveal>

            {/* Comments Section - Unified Component */}
            <ScrollReveal delay={0.12} duration={0.32}>
              <CommentSection
                allowGuest={true}
                currentUser={
                  currentUser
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
          <div className="space-y-6">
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
                    <Link
                      params={{ username: project.author.username }}
                      to="/$username"
                    >
                      <Button
                        className="w-full bg-transparent"
                        variant="outline"
                      >
                        View Profile
                      </Button>
                    </Link>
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
                        {project.views.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        Unique Visitors
                      </span>
                      <span className="font-medium">
                        {project.uniqueViews.toLocaleString()}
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
            {isOwner && (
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
            )}

            {/* Share Button - Client Component */}
            <ScrollReveal delay={isOwner ? 0.28 : 0.22} duration={0.32}>
              <Card>
                <CardContent className="p-6">
                  <ShareButton projectTitle={project.title} />
                </CardContent>
              </Card>
            </ScrollReveal>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
