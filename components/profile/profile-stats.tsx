import { Eye, FileText, Heart, LayoutGrid } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StaggerContainer, StaggerItem } from "@/components/ui/motion-wrapper";

interface ProfileStatsProps {
  stats: {
    projects: number;
    posts: number;
    likes: number;
    views: number;
  };
}

export function ProfileStats({ stats }: ProfileStatsProps) {
  const { i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const statItems = [
    {
      label: "Projects",
      value: stats.projects,
      icon: LayoutGrid,
    },
    {
      label: "Posts",
      value: stats.posts,
      icon: FileText,
    },
    {
      label: "Likes",
      value: stats.likes,
      icon: Heart,
    },
    {
      label: "Views",
      value: stats.views,
      icon: Eye,
    },
  ];

  return (
    <StaggerContainer className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {statItems.map((item) => (
        <StaggerItem key={item.label}>
          <div className="bg-card border-border group relative overflow-hidden rounded-xl border p-4 transition-all duration-300 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                  {item.label}
                </p>
                <h3 className="text-foreground mt-1 text-2xl font-bold">
                  {item.value.toLocaleString(locale)}
                </h3>
              </div>
              <div className="flex h-10 w-10 items-center justify-center transition-transform duration-300 group-hover:scale-110">
                <item.icon className="text-foreground h-5 w-5" />
              </div>
            </div>
          </div>
        </StaggerItem>
      ))}
    </StaggerContainer>
  );
}
