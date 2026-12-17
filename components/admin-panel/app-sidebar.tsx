import { NavGroup } from "@/components/admin-panel/nav-group";
import { NavUser } from "@/components/admin-panel/nav-user";
import { TeamSwitcher } from "@/components/admin-panel/team-switcher";
import { Logo } from "@/components/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import type { User } from "@/types/homepage";
import { getSidebarNavGroups } from "./data/sidebar-data";

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: User;
}

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  const userData = {
    name: user.displayName || user.name || user.username || "User",
    email: user.email || "",
    avatar: user.avatar_url || user.avatar || "",
    username: user.username,
  };

  const teams = [
    {
      name: "VibeDev ID Community",
      logo: Logo,
      plan: "Admin Dashboard",
    },
  ];

  return (
    <div className="relative">
      <Sidebar collapsible="icon" {...props}>
        <SidebarHeader>
          <TeamSwitcher teams={teams} />
        </SidebarHeader>
        <SidebarContent>
          {getSidebarNavGroups(user.role).map((group) => (
            <NavGroup key={group.title} {...group} />
          ))}
        </SidebarContent>
        <SidebarFooter>
          <NavUser user={userData} />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
    </div>
  );
}
