import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import DashboardLayoutClient from "@/app/(admin)/layout-client";
import { canAccessDashboard } from "@/lib/admin/dashboard-tabs";
import { NOINDEX_META } from "@/lib/seo/site-url";

export const Route = createFileRoute("/_admin")({
  // UI gate only, from the user the root route already resolved. Every admin
  // data action enforces its own guard (requireAdminUser / requireStaffUser).
  beforeLoad: ({ context, location }) => {
    const user = context.currentUser;
    if (!user) {
      throw redirect({
        to: "/user/auth",
        search: { redirectTo: location.href },
      });
    }
    if (!canAccessDashboard(user.role)) {
      throw redirect({ to: "/" });
    }
    return { user };
  },
  head: () => ({
    meta: [NOINDEX_META],
  }),
  component: AdminLayoutRoute,
});

function AdminLayoutRoute() {
  const { user } = Route.useRouteContext();

  return (
    <DashboardLayoutClient user={user}>
      <Outlet />
    </DashboardLayoutClient>
  );
}
