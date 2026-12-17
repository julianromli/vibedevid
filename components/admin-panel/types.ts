interface User {
  avatar: string;
  email: string;
  name: string;
}

interface Team {
  logo: React.ElementType;
  name: string;
  plan: string;
}

interface BaseNavItem {
  badge?: string;
  icon?: React.ElementType;
  title: string;
}

export type NavItem =
  | (BaseNavItem & {
      items: (BaseNavItem & { url: string })[];
      url?: never;
    })
  | (BaseNavItem & {
      url: string;
      items?: never;
    });

interface NavGroup {
  items: NavItem[];
  title: string;
}

interface SidebarData {
  navGroups: NavGroup[];
  teams: Team[];
  user: User;
}

export type { NavGroup, SidebarData };
