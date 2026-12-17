import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { SubmitProjectForm } from "@/components/ui/submit-project-form";
import { getCategories } from "@/lib/categories";
import { resolveProjectSubmitLoaderData } from "@/lib/routes/project-submit-gate";
import { NOINDEX_META } from "@/lib/seo/site-url";
import { getCurrentUser } from "@/lib/server/auth";

const loadSubmitData = createServerFn({ method: "GET" }).handler(async () => {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return { status: "unauthenticated" as const };
  }

  const categories = await getCategories();

  return {
    status: "ok" as const,
    userId: currentUser.id,
    categories,
  };
});

export const Route = createFileRoute("/project/submit")({
  loader: async () => resolveProjectSubmitLoaderData(await loadSubmitData()),
  head: () => ({
    meta: [{ title: "Submit Project | VibeDev ID" }, NOINDEX_META],
  }),
  component: ProjectSubmitRoute,
});

function ProjectSubmitRoute() {
  const { userId, categories } = Route.useLoaderData();
  const { t } = useTranslation("projectSubmit");

  return (
    <div className="bg-grid-pattern relative min-h-screen">
      <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />

      <div className="relative container mx-auto px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8">
            <h1 className="mb-2 text-3xl font-bold">{t("title")}</h1>
            <p className="text-muted-foreground">{t("description")}</p>
          </div>

          <SubmitProjectForm categories={categories} userId={userId} />
        </div>
      </div>
    </div>
  );
}
