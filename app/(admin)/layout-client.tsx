import { useState } from "react";
import { AppSidebar } from "@/components/admin-panel/app-sidebar";
import SearchProvider from "@/components/search-provider";
import { SidebarProvider } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import type { User } from "@/types/homepage";

interface Props {
  children: React.ReactNode;
  user: User;
}

export default function DashboardLayoutClient({ children, user }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-grid flex flex-1 flex-col" suppressHydrationWarning>
      <SearchProvider role={user.role} value={{ open, setOpen }}>
        <SidebarProvider>
          <AppSidebar user={user} />
          <main
            className={cn(
              "flex h-full w-full flex-col outline-none",
              "has-[div[data-layout=fixed]]:h-svh",
              "group-data-[scroll-locked=1]/body:h-full",
              "has-[data-layout=fixed]:group-data-[scroll-locked=1]/body:h-svh"
            )}
            id="main-content"
            tabIndex={-1}
          >
            {children}
          </main>
        </SidebarProvider>
      </SearchProvider>
    </div>
  );
}
