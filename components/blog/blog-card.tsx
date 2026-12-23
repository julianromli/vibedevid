import { Link } from "@tanstack/react-router";
import { Calendar, Clock, Edit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/hooks/use-locale";
import { formatDisplayDate } from "@/lib/date-format";

interface BlogCardProps {
  /** Whether the current user is the owner of this post */
  isOwner?: boolean;
  post: {
    id: string;
    slug: string;
    title: string;
    excerpt: string | null;
    cover_image: string | null;
    published_at: string | null;
    read_time_minutes: number | null;
    author: { display_name: string; avatar_url: string | null };
    tags?: string[];
  };
}

export function BlogCard({ post, isOwner = false }: BlogCardProps) {
  const locale = useLocale();
  return (
    <div className="group bg-card hover:shadow-primary/5 relative block overflow-hidden rounded-xl border transition-all duration-300 hover:shadow-lg">
      {/* Edit button for post owner - positioned top-right */}
      {isOwner ? (
        <Button
          asChild
          className="absolute top-3 right-3 z-10 h-8 gap-1.5 shadow-md backdrop-blur-sm"
          size="sm"
          variant="secondary"
        >
          <Link
            onClick={(e) => e.stopPropagation()}
            params={{ slug: post.slug }}
            to="/blog/editor/$slug"
          >
            <Edit className="h-3.5 w-3.5" />
            Edit
          </Link>
        </Button>
      ) : null}

      <Link
        className="block transition-[scale] duration-150 ease-out active:scale-[0.99] active:delay-100 motion-reduce:active:scale-100"
        params={{ slug: post.slug }}
        to="/blog/$slug"
      >
        <div className="relative aspect-[16/9] overflow-hidden">
          {post.cover_image ? (
            <img
              alt={post.title}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              decoding="async"
              height={900}
              loading="lazy"
              src={post.cover_image}
              width={1600}
            />
          ) : (
            <div className="bg-muted flex h-full w-full items-center justify-center">
              <span className="text-muted-foreground">No cover</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

          <div className="absolute right-0 bottom-0 left-0 p-6">
            {post.tags && post.tags.length > 0 && (
              <div className="mb-3 flex gap-2">
                {post.tags.slice(0, 2).map((tag) => (
                  <Badge
                    className="border-white/20 bg-white/20 text-white backdrop-blur-sm"
                    key={tag}
                    variant="secondary"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            <h3 className="mb-2 line-clamp-2 text-xl text-white md:text-2xl">
              {post.title}
            </h3>

            <div className="flex items-center gap-4 text-sm text-white/80">
              {post.read_time_minutes ? (
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {post.read_time_minutes} min read
                </span>
              ) : null}
              {post.published_at ? (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDisplayDate(post.published_at, locale, "medium")}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {post.excerpt ? (
          <div className="border-t p-4">
            <p className="text-muted-foreground line-clamp-2 text-sm">
              {post.excerpt}
            </p>
          </div>
        ) : null}
      </Link>
    </div>
  );
}
