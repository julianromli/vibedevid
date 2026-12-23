import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { NOINDEX_META } from "@/lib/seo/site-url";

export const Route = createFileRoute("/blog/editor")({
  // UI gate for both editor routes, from the user the root route already
  // resolved. The blog actions still check the session themselves. A user
  // without a username has not finished sign-up yet.
  beforeLoad: ({ context, location }) => {
    if (!context.currentUser?.username) {
      throw redirect({
        to: "/user/auth",
        search: { redirectTo: location.href },
      });
    }
  },
  head: () => ({
    meta: [{ title: "Blog Editor | VibeDev ID" }, NOINDEX_META],
  }),
  component: BlogEditorLayout,
});

function BlogEditorLayout() {
  return <Outlet />;
}
