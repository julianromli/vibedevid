import { Link, useLocation, useSearch } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DEFAULT_DASHBOARD_TAB,
  resolveDashboardTab,
} from "@/lib/admin/dashboard-tabs";
import { Badge } from "../ui/badge";
import type { NavGroup as NavGroupProps, NavItem } from "./types";

export function NavGroup({ title, items }: NavGroupProps) {
  const { setOpenMobile } = useSidebar();
  const pathname = useLocation({ select: (location) => location.pathname });
  const tab = useSearch({
    strict: false,
    select: (search) => (search as { tab?: unknown }).tab,
  });
  const dashboardTab = resolveDashboardTab(
    typeof tab === "string" ? tab : null
  );

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          if (!item.items) {
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={checkIsActive(pathname, dashboardTab, item, true)}
                  tooltip={item.title}
                >
                  <Link onClick={() => setOpenMobile(false)} to={item.url}>
                    {item.icon ? <item.icon /> : null}
                    <span>{item.title}</span>
                    {item.badge ? <NavBadge>{item.badge}</NavBadge> : null}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          }
          return (
            <Collapsible
              className="group/collapsible"
              defaultOpen={checkIsActive(pathname, dashboardTab, item, true)}
              key={item.title}
            >
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton tooltip={item.title}>
                    {item.icon ? <item.icon /> : null}
                    <span>{item.title}</span>
                    {item.badge ? <NavBadge>{item.badge}</NavBadge> : null}
                    <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent className="CollapsibleContent">
                  <SidebarMenuSub>
                    {item.items.map((subItem) => (
                      <SidebarMenuSubItem key={subItem.title}>
                        <SidebarMenuSubButton
                          asChild
                          isActive={checkIsActive(
                            pathname,
                            dashboardTab,
                            subItem
                          )}
                        >
                          <Link
                            onClick={() => setOpenMobile(false)}
                            to={subItem.url}
                          >
                            {subItem.icon ? <subItem.icon /> : null}
                            <span>{subItem.title}</span>
                            {subItem.badge ? (
                              <NavBadge>{subItem.badge}</NavBadge>
                            ) : null}
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}

const NavBadge = ({ children }: { children: ReactNode }) => (
  <Badge className="rounded-full px-1 py-0 text-xs">{children}</Badge>
);

function checkIsActive(
  pathname: string,
  dashboardTab: string,
  item: NavItem,
  mainNav = false
): boolean {
  if (item.items?.length) {
    return item.items.some((subItem) =>
      checkIsActive(pathname, dashboardTab, subItem)
    );
  }

  if (!item.url) {
    return false;
  }

  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const itemTab = getDashboardTabFromNavUrl(item.url);
    if (itemTab !== null) {
      return dashboardTab === itemTab;
    }
  }

  const [itemPath] = item.url.split("?");
  const [, pathnameRoot] = pathname.split("/");
  const [, itemRoot] = itemPath.split("/");
  return (
    pathname === itemPath ||
    (mainNav && pathnameRoot !== "" && pathnameRoot === itemRoot)
  );
}

function getDashboardTabFromNavUrl(url: string | undefined): string | null {
  if (!url?.startsWith("/dashboard")) {
    return null;
  }

  const queryIndex = url.indexOf("?");
  if (queryIndex === -1) {
    return DEFAULT_DASHBOARD_TAB;
  }

  const params = new URLSearchParams(url.slice(queryIndex));
  return resolveDashboardTab(params.get("tab"));
}
