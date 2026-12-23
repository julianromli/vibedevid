import { createFileRoute } from "@tanstack/react-router";
import AuthPage from "@/app/user/auth/page";
import { metaT } from "@/lib/seo/page-meta";
import { NOINDEX_META } from "@/lib/seo/site-url";

export interface AuthSearch {
  redirectTo?: string;
  step?: "code";
}

export const Route = createFileRoute("/user/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    redirectTo:
      typeof search.redirectTo === "string" ? search.redirectTo : undefined,
    step: search.step === "code" ? "code" : undefined,
  }),
  head: ({ match }) => ({
    meta: [
      { title: metaT(match.context.locale)("pages.auth.title") },
      NOINDEX_META,
    ],
  }),
  component: UserAuthRoute,
});

function UserAuthRoute() {
  const { step, redirectTo } = Route.useSearch();
  return <AuthPage redirectTo={redirectTo} step={step} />;
}
