import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Heart, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { StaggerContainer, StaggerItem } from "@/components/ui/motion-wrapper";

interface ProjectTabItem {
  category: string | null;
  comments_count: number;
  created_at: string;
  description: string | null;
  id: string;
  likes: number;
  slug: string;
  thumbnail_url: string | null;
  title: string;
}

interface ProjectTabProps {
  projects: ProjectTabItem[];
}

export function ProjectTab({ projects }: ProjectTabProps) {
  const { i18n } = useTranslation();
  const dateFormat = new Intl.DateTimeFormat(
    i18n.resolvedLanguage ?? i18n.language
  );

  return (
    <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <StaggerItem key={project.id}>
          <Link
            className="group bg-card hover:shadow-primary/5 flex h-full flex-col overflow-hidden rounded-xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            params={{ slug: project.slug }}
            to="/project/$slug"
          >
            <div className="bg-muted relative aspect-video overflow-hidden">
              <Image
                alt={project.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                layout="fullWidth"
                onError={(e) => {
                  e.currentTarget.src = "/placeholder.svg";
                }}
                src={project.thumbnail_url || "/placeholder.svg"}
              />
              {project.category ? (
                <Badge
                  className="bg-background/80 absolute top-3 right-3 backdrop-blur-sm"
                  variant="secondary"
                >
                  {project.category}
                </Badge>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col p-5">
              <h3 className="group-hover:text-primary mb-2 line-clamp-1 text-lg font-bold transition-colors">
                {project.title}
              </h3>
              <p className="text-muted-foreground mb-4 line-clamp-2 flex-1 text-sm">
                {project.description}
              </p>

              <div className="text-muted-foreground mt-auto flex items-center gap-4 border-t pt-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5" />
                  <span>{project.likes || 0}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{project.comments_count || 0}</span>
                </div>
                <div className="ml-auto text-xs">
                  {dateFormat.format(new Date(project.created_at))}
                </div>
              </div>
            </div>
          </Link>
        </StaggerItem>
      ))}
    </StaggerContainer>
  );
}
