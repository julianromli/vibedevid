import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { HeartButtonDisplay } from "@/components/ui/heart-button-display";
import { ScrollReveal } from "@/components/ui/motion-wrapper";
import { UserAvatar } from "@/components/ui/user-avatar";
import { UserDisplayName } from "@/components/ui/user-display-name";
import { ViewCountDisplay } from "@/components/ui/view-count-display";
import type { Project } from "@/types/homepage";

const FALLBACK_THUMBNAIL = "/vibedev-guest-avatar.png";

interface ProjectCardProps {
  /** Load the thumbnail right away (cards in the first row). */
  eager?: boolean;
  /** Position in the grid; staggers the entrance within a row of three. */
  index: number;
  project: Project;
}

/** A project in the home showcase and the project list grids. */
export function ProjectCard({
  project,
  index,
  eager = false,
}: ProjectCardProps) {
  return (
    <ScrollReveal
      className="[contain-intrinsic-size:0_500px] [content-visibility:auto]"
      delay={Math.min((index % 3) * 0.08, 0.24)}
      duration={0.36}
    >
      <div className="group my-4 transition-transform duration-200 ease-out motion-safe:hover:-translate-y-0.5">
        <Link
          className="block transition-[scale] duration-150 ease-out active:scale-[0.99] active:delay-100 motion-reduce:active:scale-100"
          params={{ slug: project.slug }}
          to="/project/$slug"
        >
          <div className="bg-background border-border/60 relative mb-4 aspect-video overflow-hidden rounded-lg border shadow-sm transition-shadow duration-300 hover:shadow-md motion-reduce:transition-none">
            <Image
              alt={project.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              decoding="async"
              layout="fullWidth"
              loading={eager ? "eager" : "lazy"}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_THUMBNAIL;
              }}
              src={project.image || FALLBACK_THUMBNAIL}
            />

            <div className="absolute top-3 left-3">
              <span className="text-foreground border-border/70 bg-background/85 rounded-full border px-2 py-1 text-xs backdrop-blur-sm">
                {project.category}
              </span>
            </div>
          </div>

          <h3 className="text-foreground group-hover:text-primary line-clamp-2 text-lg leading-tight font-semibold transition-colors duration-300">
            {project.title}
          </h3>
        </Link>

        <div className="mt-3 flex items-center justify-between">
          <Link
            className="flex items-center gap-2.5 transition-opacity hover:opacity-80"
            params={{ username: project.author.username }}
            to="/$username"
          >
            <UserAvatar
              className="ring-muted ring-2"
              size="sm"
              user={{
                name: project.author.name,
                username: project.author.username,
                avatar: project.author.avatar,
              }}
            />
            <UserDisplayName
              className="text-muted-foreground text-sm font-medium"
              name={project.author.name}
              role={project.author.role}
            />
          </Link>
          <div className="flex items-center gap-3">
            <ViewCountDisplay views={project.views || 0} />
            <HeartButtonDisplay likes={project.likes || 0} />
          </div>
        </div>
      </div>
    </ScrollReveal>
  );
}
