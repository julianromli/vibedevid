import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import ProfilePage from "@/app/[username]/page";
import { loadProfilePageData } from "@/app/[username]/profile-data";
import {
  isReservedProfileSlug,
  parseProfileUsernameParam,
} from "@/lib/reserved-profile-slugs";
import { metaT, publicPageHead } from "@/lib/seo/page-meta";
import { profilePageSchema } from "@/lib/seo/schema-templates";
import { NOINDEX_META } from "@/lib/seo/site-url";

/**
 * Server-only profile data fetching. Wrapped in `createServerFn` so
 * server-only Drizzle queries never execute (or get bundled) on the client
 * when the loader re-runs during client-side navigation.
 */
const loadProfile = createServerFn({ method: "GET" })
  .validator(z.object({ username: z.string().min(1) }))
  .handler(async ({ data: { username } }) => loadProfilePageData(username));

export const Route = createFileRoute("/$username")({
  params: {
    parse: ({ username }) => parseProfileUsernameParam(username),
  },
  loader: async ({ params }) => {
    if (isReservedProfileSlug(params.username)) {
      throw notFound();
    }
    const data = await loadProfile({ data: { username: params.username } });
    if (!data.user) {
      throw notFound();
    }
    return { ...data, user: data.user };
  },
  head: ({ loaderData, match }) => {
    const { locale } = match.context;
    const user = loaderData?.user;
    if (!user) {
      return { meta: [NOINDEX_META] };
    }

    const name = user.display_name || user.username;
    const description = (
      user.bio || metaT(locale)("profileDescription", { name })
    ).slice(0, 160);

    return publicPageHead({
      title: `${name} (@${user.username}) | VibeDev ID`,
      description,
      path: `/${user.username}`,
      image: user.avatar_url,
      type: "profile",
      locale,
    });
  },
  component: UsernameRoute,
});

function UsernameRoute() {
  const data = Route.useLoaderData();

  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify(profilePageSchema(data.user))}
      </script>
      <ProfilePage data={data} />
    </>
  );
}
