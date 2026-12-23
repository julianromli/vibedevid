import { Link } from "@tanstack/react-router";
import { Calendar, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { StaggerContainer, StaggerItem } from "@/components/ui/motion-wrapper";

interface BlogPostTag {
  post_tags: { name: string } | null;
}

interface UserBlogPost {
  cover_image: string | null;
  excerpt: string | null;
  id: string;
  published_at: string | null;
  read_time_minutes: number | null;
  slug: string;
  tags?: BlogPostTag[];
  title: string;
}

interface BlogTabProps {
  posts: UserBlogPost[];
}

export function BlogTab({ posts }: BlogTabProps) {
  const { i18n } = useTranslation();
  const dateFormat = new Intl.DateTimeFormat(
    i18n.resolvedLanguage ?? i18n.language,
    { dateStyle: "medium" }
  );

  return (
    <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => {
        const tags =
          post.tags?.map((t) => t.post_tags?.name).filter(Boolean) || [];

        return (
          <StaggerItem key={post.id}>
            <Link
              className="group bg-card hover:shadow-primary/5 flex h-full flex-col overflow-hidden rounded-xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              params={{ slug: post.slug }}
              to="/blog/$slug"
            >
              <div className="bg-muted relative aspect-[16/9] overflow-hidden">
                {post.cover_image ? (
                  <img
                    alt={post.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    height={360}
                    loading="lazy"
                    src={post.cover_image}
                    width={640}
                  />
                ) : (
                  <div className="bg-muted flex h-full w-full items-center justify-center">
                    <span className="text-muted-foreground">No Cover</span>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />

                <div className="absolute right-3 bottom-3 left-3 flex flex-wrap gap-1.5">
                  {tags.slice(0, 3).map((tag) => (
                    <Badge
                      className="border-white/10 bg-black/40 px-2 py-0.5 text-xs text-white backdrop-blur-md hover:bg-black/60"
                      key={tag}
                      variant="secondary"
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="group-hover:text-primary mb-2 line-clamp-2 text-lg leading-tight font-bold transition-colors">
                  {post.title}
                </h3>

                <p className="text-muted-foreground mb-4 line-clamp-2 flex-1 text-sm">
                  {post.excerpt || "No excerpt available."}
                </p>

                <div className="mt-auto flex items-center justify-between border-t pt-4">
                  <div className="text-muted-foreground flex items-center gap-3 text-xs">
                    {post.published_at ? (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {dateFormat.format(new Date(post.published_at))}
                      </span>
                    ) : null}
                  </div>
                  {post.read_time_minutes ? (
                    <span className="text-muted-foreground flex items-center gap-1 text-xs">
                      <Clock className="h-3.5 w-3.5" />
                      {post.read_time_minutes} min
                    </span>
                  ) : null}
                </div>
              </div>
            </Link>
          </StaggerItem>
        );
      })}
    </StaggerContainer>
  );
}
