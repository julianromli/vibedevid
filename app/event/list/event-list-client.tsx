import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { EventCard } from "@/components/event/event-card";
import { EventFilterControls } from "@/components/event/event-filter-controls";
import { SubmitEventSection } from "@/components/event/submit-event-section";
import { PageBreadcrumbs } from "@/components/seo/page-breadcrumbs";
import { Footer } from "@/components/ui/footer";
import {
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/motion-wrapper";
import { Navbar } from "@/components/ui/navbar";
import { useCurrentUser } from "@/hooks/use-current-user";
import { applyFilters } from "@/lib/events-utils";
import type { AIEvent, EventCategory, EventLocationType } from "@/types/events";

export interface EventListSearch {
  category: EventCategory | "All";
  location: EventLocationType | "All";
  sort: "nearest" | "latest";
  view: "grid" | "list";
}

interface EventListClientProps {
  initialEvents: AIEvent[];
  /** Filters, sort and view mode, kept in the URL (see routes/event.list.tsx). */
  search: EventListSearch;
}

export default function EventListClient({
  initialEvents,
  search,
}: EventListClientProps) {
  const user = useCurrentUser();
  const isLoggedIn = Boolean(user);
  const { t } = useTranslation("common");
  const { t: tEvents } = useTranslation("eventList");

  const navigate = useNavigate({ from: "/event/list" });
  const viewMode = search.view;

  const updateSearch = (patch: Partial<EventListSearch>) =>
    navigate({
      search: (prev) => ({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });

  const filteredEvents = applyFilters(initialEvents, {
    category: search.category,
    locationType: search.location,
    sort: search.sort,
  });

  return (
    <div className="bg-background min-h-svh">
      {/* Background pattern sama seperti project list */}
      <div className="bg-grid-pattern relative min-h-svh">
        {/* Background Gradient Overlay */}
        <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />

        <Navbar showNavigation={true} />

        <main
          className="relative bg-transparent py-12 pt-24 outline-none"
          id="main-content"
          tabIndex={-1}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Header */}
            <PageBreadcrumbs
              items={[
                { name: t("breadcrumbs.home"), href: "/" },
                { name: t("breadcrumbs.events"), href: "/event/list" },
              ]}
            />
            <ScrollReveal className="mb-12 text-center">
              <h1 className="text-foreground mb-4 text-4xl font-bold tracking-tight lg:text-5xl">
                {t("eventsTitle")}
              </h1>
              <p className="text-muted-foreground mx-auto max-w-2xl text-xl">
                {t("eventsIntro")}
              </p>
            </ScrollReveal>

            {/* Filter Controls */}
            <div className="mb-8 flex justify-center">
              <EventFilterControls
                selectedCategory={search.category}
                selectedLocation={search.location}
                selectedSort={search.sort}
                setSelectedCategory={(category) => updateSearch({ category })}
                setSelectedLocation={(location) => updateSearch({ location })}
                setSelectedSort={(sort) => updateSearch({ sort })}
                setViewMode={(view) => updateSearch({ view })}
                viewMode={viewMode}
              />
            </div>

            {/* Event Grid/List - Responsive layout based on viewMode */}
            <StaggerContainer
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                  : "flex flex-col gap-4"
              }
              key={viewMode}
            >
              {filteredEvents.map((event) => (
                <StaggerItem key={event.id}>
                  <EventCard event={event} variant={viewMode} />
                </StaggerItem>
              ))}
            </StaggerContainer>

            {/* Empty State */}
            {filteredEvents.length === 0 && (
              <div className="py-12 text-center">
                <p className="text-muted-foreground mb-4 text-xl">
                  {tEvents("empty")}
                </p>
                <button
                  className="text-primary hover:underline"
                  onClick={() =>
                    updateSearch({
                      category: "All",
                      location: "All",
                      sort: "nearest",
                    })
                  }
                  type="button"
                >
                  {tEvents("resetFilters")}
                </button>
              </div>
            )}

            {/* Stats info */}
            {filteredEvents.length > 0 && (
              <div className="mt-8 text-center">
                <p className="text-muted-foreground">
                  {tEvents("showing", { count: filteredEvents.length })}
                </p>
              </div>
            )}
          </div>
        </main>

        {/* Submit Event Section */}
        <SubmitEventSection isLoggedIn={isLoggedIn} user={user} />

        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
}
