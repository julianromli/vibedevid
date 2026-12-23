import { createFileRoute, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { SubmitProjectForm } from "@/components/ui/submit-project-form";
import { getCategories } from "@/lib/categories";
import { NOINDEX_META } from "@/lib/seo/site-url";

const loadSubmitCategories = createServerFn({ method: "GET" }).handler(() =>
  getCategories()
);

export const Route = createFileRoute("/project/submit")({
  // The root route already resolved the user; signed-out visitors sign in first.
  beforeLoad: ({ context }) => {
    if (!context.currentUser) {
      throw redirect({
        to: "/user/auth",
        search: { redirectTo: "/project/submit" },
      });
    }
  },
  loader: async () => ({ categories: await loadSubmitCategories() }),
  head: () => ({
    meta: [{ title: "Submit Project | VibeDev ID" }, NOINDEX_META],
  }),
  component: ProjectSubmitRoute,
});

function ProjectSubmitRoute() {
  const { categories } = Route.useLoaderData();
  const { t } = useTranslation("projectSubmit");

  return (
    <div className="bg-grid-pattern relative min-h-svh">
      <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />

      <main
        className="relative container mx-auto px-4 py-8 outline-none"
        id="main-content"
        tabIndex={-1}
      >
        <div className="mx-auto max-w-2xl">
          <div className="mb-8">
            <h1 className="mb-2 text-3xl font-bold">{t("title")}</h1>
            <p className="text-muted-foreground">{t("description")}</p>
          </div>

          <SubmitProjectForm categories={categories} />
        </div>
      </main>
    </div>
  );
}
