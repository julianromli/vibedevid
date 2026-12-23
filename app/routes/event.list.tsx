import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import EventListClient from "@/app/event/list/event-list-client";
import { staticPageHead } from "@/lib/seo/page-meta";
import { fetchApprovedEvents } from "@/lib/server/events-public";

// Server function: the loader also runs in the browser on client navigation,
// and fetchApprovedEvents talks to the DB.
const loadApprovedEvents = createServerFn({ method: "GET" }).handler(() =>
  fetchApprovedEvents()
);

export const Route = createFileRoute("/event/list")({
  // Filters, sort and view mode live in the URL so they survive reloads and
  // shared links, and SSR renders the chosen layout (no grid→list shift).
  validateSearch: z.object({
    category: z
      .enum(["All", "workshop", "meetup", "conference", "hackathon"])
      .default("All")
      .catch("All"),
    location: z
      .enum(["All", "online", "offline", "hybrid"])
      .default("All")
      .catch("All"),
    sort: z.enum(["nearest", "latest"]).default("nearest").catch("nearest"),
    view: z.enum(["grid", "list"]).default("grid").catch("grid"),
  }),
  // Keep defaults out of the URL: /event/list stays /event/list.
  search: {
    middlewares: [
      stripSearchParams({
        category: "All",
        location: "All",
        sort: "nearest",
        view: "grid",
      }),
    ],
  },
  // Mirror the previous server-side 60s cache: keep loader data fresh for 60s
  // before revalidating, and retain it in memory for 5 minutes.
  staleTime: 60_000,
  gcTime: 5 * 60_000,
  loader: async () => {
    const initialEvents = await loadApprovedEvents();
    return { initialEvents };
  },
  head: ({ match }) =>
    staticPageHead("events", "/event/list", match.context.locale),
  component: EventListRoute,
});

function EventListRoute() {
  const { initialEvents } = Route.useLoaderData();
  const search = Route.useSearch();

  return <EventListClient initialEvents={initialEvents} search={search} />;
}
