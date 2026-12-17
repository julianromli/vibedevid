import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { Calendar, Clock, Eye } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BlogViewTracker } from "@/components/blog/blog-view-tracker";
import { PageBreadcrumbs } from "@/components/seo/page-breadcrumbs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CommentSection } from "@/components/ui/comment-section";
import { Footer } from "@/components/ui/footer";
import { Navbar } from "@/components/ui/navbar";
import { UserDisplayName } from "@/components/ui/user-display-name";
import type { getComments } from "@/lib/actions/comments";
import { contentToHtml } from "@/lib/blog-utils";
import type { PublishedPostDetail } from "@/lib/server/blog-public";
import { slugifyTitle } from "@/lib/slug";

type InitialComments = Awaited<ReturnType<typeof getComments>>["comments"];

interface BlogUserData {
  avatar: string;
  email: string;
  id: string;
  name: string;
  role: number | null;
  username: string;
}

function BlogAuthorBio({
  author,
  authorName,
  authorSlug,
  label,
}: {
  author: NonNullable<PublishedPostDetail["author"]>;
  authorName: string;
  authorSlug: string | null;
  label: string;
}) {
  return (
    <aside
      aria-label={label}
      className="border-border mt-12 flex gap-4 rounded-xl border p-5"
    >
      <Avatar className="h-12 w-12">
        <AvatarImage alt="" src={author.avatar_url ?? undefined} />
        <AvatarFallback>{authorName.charAt(0)}</AvatarFallback>
      </Avatar>
      <div>
        <p className="text-muted-foreground text-sm">{label}</p>
        {authorSlug ? (
          <Link
            className="text-foreground font-semibold hover:underline"
            params={{ username: authorSlug }}
            to="/$username"
          >
            {authorName}
          </Link>
        ) : (
          <p className="text-foreground font-semibold">{authorName}</p>
        )}
        {author.bio ? (
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            {author.bio}
          </p>
        ) : null}
      </div>
    </aside>
  );
}

export interface BlogPostDataProps {
  commentUser: { id: string; name: string; avatar?: string } | null;
  initialComments: InitialComments;
  isLoggedIn: boolean;
  post: PublishedPostDetail;
  userData: BlogUserData | null;
  viewCount: number;
}

export default function BlogPostData({
  post,
  viewCount,
  initialComments,
  isLoggedIn,
  userData,
  commentUser,
}: BlogPostDataProps) {
  // Flatten tags from nested structure
  const { t } = useTranslation("common");
  const postTags: string[] = post.tags
    .map((tag) => tag.post_tags?.name ?? "")
    .filter((name) => name.length > 0);
  const authorSlug = post.author?.username
    ? slugifyTitle(post.author.username)
    : null;
  const authorName = post.author?.display_name ?? "Anonymous";
  const renderPostContent = () => {
    // Loader data is deserialized at runtime; keep the null guard even though
    // the declared type excludes null.
    const content: unknown = post.content;
    if (typeof content === "object" && content !== null) {
      return (
        <div
          // biome-ignore lint/security/noDangerouslySetInnerHtml: sanitized via DOMPurify in contentToHtml
          dangerouslySetInnerHTML={{
            __html: contentToHtml(content as Record<string, unknown>),
          }}
        />
      );
    }
    return <p>{typeof content === "string" ? content : ""}</p>;
  };
  const authorContent = (
    <>
      <Avatar className="h-8 w-8">
        <AvatarImage src={post.author?.avatar_url ?? undefined} />
        <AvatarFallback>
          {post.author?.display_name?.charAt(0) ?? "A"}
        </AvatarFallback>
      </Avatar>
      <UserDisplayName
        className="text-foreground font-medium"
        name={authorName}
        role={post.author?.role ?? null}
      />
    </>
  );

  return (
    <article className="bg-background min-h-screen">
      <BlogViewTracker postId={post.id} />
      <Navbar
        isLoggedIn={isLoggedIn}
        showNavigation={true}
        user={userData ?? undefined}
      />

      <header className="relative min-h-[60vh] overflow-hidden pt-16">
        {post.cover_image ? (
          <img
            alt={post.title}
            className="absolute inset-0 h-full w-full object-cover"
            decoding="async"
            fetchPriority="high"
            height={900}
            loading="eager"
            src={post.cover_image}
            width={1600}
          />
        ) : (
          <div className="from-primary/20 to-primary/5 h-full w-full bg-gradient-to-br" />
        )}
        <div className="from-background via-background/60 absolute inset-0 bg-gradient-to-t to-transparent" />

        <div className="relative z-10 mx-auto max-w-4xl px-4 pt-8 md:px-8">
          <div className="bg-background/85 inline-flex max-w-full rounded-md px-3 py-1 backdrop-blur-sm">
            <PageBreadcrumbs
              className="mb-0"
              items={[
                { name: t("breadcrumbs.home"), href: "/" },
                { name: t("breadcrumbs.blog"), href: "/blog" },
                { name: post.title, href: `/blog/${post.slug}` },
              ]}
            />
          </div>
        </div>

        <div className="absolute right-0 bottom-0 left-0 pb-12 md:pb-20">
          <div className="mx-auto max-w-4xl px-4 md:px-8">
            <h1 className="mb-6 text-3xl font-bold tracking-tight md:text-5xl">
              {post.title}
            </h1>

            <div className="text-muted-foreground flex flex-wrap items-center gap-6 text-sm">
              {authorSlug ? (
                <Link
                  className="hover:text-foreground flex items-center gap-2 transition-colors"
                  params={{ username: authorSlug }}
                  to="/$username"
                >
                  {authorContent}
                </Link>
              ) : (
                <span className="flex items-center gap-2">{authorContent}</span>
              )}

              {post.published_at ? (
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {format(new Date(post.published_at), "MMMM d, yyyy")}
                </span>
              ) : null}

              {post.read_time_minutes ? (
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {post.read_time_minutes} min read
                </span>
              ) : null}

              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" />
                {(viewCount || 0).toLocaleString()} views
              </span>
            </div>

            {/* Tags Section */}
            {postTags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {postTags.map((tag) => (
                  <Badge
                    className="border-foreground/20 bg-background/50 hover:border-foreground/40 hover:bg-background/80 px-3 py-1 text-sm backdrop-blur-sm transition-colors"
                    key={tag}
                    variant="outline"
                  >
                    <span className="text-muted-foreground">#</span>
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-12 md:px-8">
        {post.excerpt ? (
          <p className="text-muted-foreground mb-8 text-xl italic">
            {post.excerpt}
          </p>
        ) : null}

        <div className="prose prose-lg prose-neutral dark:prose-invert max-w-none">
          {renderPostContent()}
        </div>

        {post.author ? (
          <BlogAuthorBio
            author={post.author}
            authorName={authorName}
            authorSlug={authorSlug}
            label={t("author")}
          />
        ) : null}

        <hr className="border-border my-12" />

        <CommentSection
          allowGuest={false}
          currentUser={commentUser}
          entityId={post.id}
          entityType="post"
          initialComments={initialComments}
          isLoggedIn={isLoggedIn}
          key={post.id}
        />
      </div>

      <Footer />
    </article>
  );
}
