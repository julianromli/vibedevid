"use client";

import { useEffect, useState } from "react";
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

type ViewMode = "grid" | "list";
const EVENT_VIEW_MODE_STORAGE_KEY = "eventViewMode";

function getStoredViewMode(): ViewMode | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const saved = window.localStorage.getItem(EVENT_VIEW_MODE_STORAGE_KEY);
    if (saved === "grid" || saved === "list") {
      return saved;
    }
  } catch {
    return null;
  }

  return null;
}

function persistViewMode(mode: ViewMode): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(EVENT_VIEW_MODE_STORAGE_KEY, mode);
  } catch {
    // Storage can be unavailable (private mode, quota); the preference is optional.
  }
}

interface EventListClientProps {
  initialEvents: AIEvent[];
}

export default function EventListClient({
  initialEvents,
}: EventListClientProps) {
  const user = useCurrentUser();
  const isLoggedIn = Boolean(user);
  const { t } = useTranslation("common");

  // Filter and sort state
  const [selectedCategory, setSelectedCategory] = useState<
    EventCategory | "All"
  >("All");
  const [selectedLocation, setSelectedLocation] = useState<
    EventLocationType | "All"
  >("All");
  const [selectedSort, setSelectedSort] = useState<"nearest" | "latest">(
    "nearest"
  );

  // View mode state with localStorage persistence
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  useEffect(() => {
    const saved = getStoredViewMode();
    if (saved) {
      setViewMode(saved);
    }
  }, []);

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    persistViewMode(mode);
  };

  // Apply filters and sort to mock data
  const filteredEvents = applyFilters(initialEvents, {
    category: selectedCategory,
    locationType: selectedLocation,
    sort: selectedSort,
  });

  return (
    <div className="bg-background min-h-screen">
      {/* Background pattern sama seperti project list */}
      <div className="bg-grid-pattern relative min-h-screen">
        {/* Background Gradient Overlay */}
        <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />

        <Navbar
          isLoggedIn={isLoggedIn}
          showNavigation={true}
          user={user ?? undefined}
        />

        {/* Main Content */}
        <section className="relative bg-transparent py-12 pt-24">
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
                selectedCategory={selectedCategory}
                selectedLocation={selectedLocation}
                selectedSort={selectedSort}
                setSelectedCategory={setSelectedCategory}
                setSelectedLocation={setSelectedLocation}
                setSelectedSort={setSelectedSort}
                setViewMode={handleViewModeChange}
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
                  Tidak ada event yang sesuai dengan filter
                </p>
                <button
                  className="text-primary hover:underline"
                  onClick={() => {
                    setSelectedCategory("All");
                    setSelectedLocation("All");
                    setSelectedSort("nearest");
                  }}
                  type="button"
                >
                  Reset filter
                </button>
              </div>
            )}

            {/* Stats info */}
            {filteredEvents.length > 0 && (
              <div className="mt-8 text-center">
                <p className="text-muted-foreground">
                  Menampilkan {filteredEvents.length} event AI di Indonesia
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Submit Event Section */}
        <SubmitEventSection isLoggedIn={isLoggedIn} user={user} />

        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
}
