import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import EventDetailData from "@/app/event/[slug]/event-detail-data";
import { metaT, publicPageHead } from "@/lib/seo/page-meta";
import { eventSchema } from "@/lib/seo/schema-templates";
import {
  fetchEventBySlug,
  fetchRelatedEvents,
} from "@/lib/server/events-public";

const loadEventData = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1) }))
  .handler(async ({ data: { slug } }) => {
    const event = await fetchEventBySlug(slug);
    if (!event) {
      throw notFound();
    }

    const relatedEvents = await fetchRelatedEvents(event.category, event.id);
    return { event, relatedEvents };
  });

export const Route = createFileRoute("/event/$slug")({
  loader: async ({ params }) => loadEventData({ data: { slug: params.slug } }),
  head: ({ loaderData, match }) => {
    const event = loaderData?.event;
    const { locale } = match.context;

    if (!event) {
      return {
        meta: [{ title: metaT(locale)("eventNotFound") }],
      };
    }

    const description = event.description.slice(0, 160);

    return publicPageHead({
      title: `${event.name} | VibeDev ID`,
      description,
      path: `/event/${event.slug}`,
      image: event.coverImage,
      locale,
    });
  },
  component: EventDetailRoute,
});

function EventDetailRoute() {
  const { event, relatedEvents } = Route.useLoaderData();

  const eventData = eventSchema(event);

  return (
    <>
      <script type="application/ld+json">{JSON.stringify(eventData)}</script>
      <EventDetailData event={event} relatedEvents={relatedEvents} />
    </>
  );
}
