import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ProjectDetailsData } from "@/app/project/[slug]/page";
import ProjectDetailsPage from "@/app/project/[slug]/page";
import { getComments } from "@/lib/actions/comments";
import { getCategories } from "@/lib/categories";
import { metaT, publicPageHead } from "@/lib/seo/page-meta";
import { softwareApplicationSchema } from "@/lib/seo/schema-templates";
import { getServerSession } from "@/lib/server/auth";
import { getProjectBySlug } from "@/lib/server/project-public";

/**
 * Server-only data fetching for a project detail page. Wrapped in
 * `createServerFn` so server-only Drizzle queries never execute (or get
 * bundled) on the client when the loader re-runs during client-side navigation.
 *
 * The viewer comes from the session (request-cached, so SSR reuses the root
 * `beforeLoad` lookup), never from client input: ownership unlocks the
 * screenshot keys.
 */
const loadProjectData = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1) }))
  .handler(async ({ data: { slug } }): Promise<ProjectDetailsData> => {
    const session = await getServerSession();
    const viewerId = session?.user?.id ?? null;
    const read = await getProjectBySlug(slug, viewerId);

    if (!read) {
      throw notFound();
    }

    const isOwner = viewerId !== null && read.authorId === viewerId;
    const [{ comments: initialComments }, categories] = await Promise.all([
      getComments("project", String(read.project.id)),
      // Only the owner's edit form needs the category list.
      isOwner ? getCategories() : [],
    ]);

    return {
      slug,
      project: read.project,
      isLiked: read.isLiked,
      categories,
      initialComments,
      isOwner,
      ownerImageKeys: isOwner ? read.imageKeys : [],
    };
  });

export const Route = createFileRoute("/project/$slug")({
  loader: async ({ params }): Promise<ProjectDetailsData> =>
    loadProjectData({ data: { slug: params.slug } }),
  head: ({ loaderData, match }) => {
    const { locale } = match.context;
    const project = loaderData?.project;
    if (!project) {
      return { meta: [{ title: metaT(locale)("projectNotFound") }] };
    }

    const description = (project.tagline || project.description || "").slice(
      0,
      160
    );
    const image = project.image || project.faviconUrl || undefined;

    return publicPageHead({
      title: `${project.title} | VibeDev ID`,
      description,
      path: `/project/${project.slug}`,
      image,
      locale,
    });
  },
  component: ProjectDetailRoute,
});

function ProjectDetailRoute() {
  const data = Route.useLoaderData();
  const { project } = data;

  const appSchema = project ? softwareApplicationSchema(project) : null;

  return (
    <>
      {appSchema ? (
        <script type="application/ld+json">{JSON.stringify(appSchema)}</script>
      ) : null}
      <ProjectDetailsPage data={data} />
    </>
  );
}
