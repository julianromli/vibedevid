import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { ArrowLeft, Calendar, ExternalLink, MapPin, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EventCard } from "@/components/event/event-card";
import { EventShareButton } from "@/components/event/event-share-button";
import { PageBreadcrumbs } from "@/components/seo/page-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Footer } from "@/components/ui/footer";
import { Navbar } from "@/components/ui/navbar";
import { formatEventDateRange } from "@/lib/events-utils";
import type { getCurrentUser } from "@/lib/server/auth";
import type {
  fetchEventBySlug,
  fetchRelatedEvents,
} from "@/lib/server/events-public";

type EventData = NonNullable<Awaited<ReturnType<typeof fetchEventBySlug>>>;
type RelatedEvents = NonNullable<
  Awaited<ReturnType<typeof fetchRelatedEvents>>
>;
type CurrentUser = Awaited<ReturnType<typeof getCurrentUser>>;

export interface EventDetailDataProps {
  currentUser: CurrentUser;
  event: EventData;
  relatedEvents: RelatedEvents;
}

function statusBadgeVariant(
  status: string
): "default" | "secondary" | "outline" {
  if (status === "upcoming") {
    return "default";
  }
  if (status === "ongoing") {
    return "secondary";
  }
  return "outline";
}

export default function EventDetailData({
  event,
  relatedEvents,
  currentUser,
}: EventDetailDataProps) {
  const { t } = useTranslation("common");
  const isPastEvent = event.status === "past";
  const formattedDate = formatEventDateRange(
    event.date,
    event.time,
    event.endDate,
    event.endTime
  );

  return (
    <div className="bg-background min-h-screen">
      <Navbar
        isLoggedIn={!!currentUser}
        showNavigation={true}
        user={currentUser || undefined}
      />

      <main className="container mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <PageBreadcrumbs
          items={[
            { name: t("breadcrumbs.home"), href: "/" },
            { name: t("breadcrumbs.events"), href: "/event/list" },
            { name: event.name, href: `/event/${event.slug}` },
          ]}
        />

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main Content Area */}
          <div className="space-y-8 lg:col-span-8">
            {/* Header Section */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="capitalize" variant="secondary">
                  {event.category}
                </Badge>
                <Badge
                  className="capitalize"
                  variant={statusBadgeVariant(event.status)}
                >
                  {event.status}
                </Badge>
              </div>
              <h1 className="text-4xl font-bold tracking-tight lg:text-5xl">
                {event.name}
              </h1>
            </div>

            {/* Cover Image */}
            <div className="bg-muted relative overflow-hidden rounded-xl border shadow-sm">
              <Image
                alt={event.name}
                className="h-auto w-full object-contain transition-transform duration-700 hover:scale-105"
                height={675}
                src={event.coverImage}
                width={1200}
              />
              <div className="absolute inset-0" />
            </div>

            {/* Bento Info Grid */}
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="bg-muted/30 hover:bg-muted/50 border-none shadow-none transition-colors">
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="bg-primary/10 text-primary w-fit rounded-lg p-2">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                      Date & Time
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {formattedDate}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-muted/30 hover:bg-muted/50 border-none shadow-none transition-colors">
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="bg-primary/10 text-primary w-fit rounded-lg p-2">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                      Location
                    </p>
                    <p className="mt-1 text-sm font-semibold capitalize">
                      {event.locationType}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {event.locationDetail}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-muted/30 hover:bg-muted/50 border-none shadow-none transition-colors">
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="bg-primary/10 text-primary w-fit rounded-lg p-2">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                      Organizer
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {event.organizer}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Description */}
            <div className="prose prose-neutral dark:prose-invert max-w-none">
              <h2 className="mb-4 font-bold">About this Event</h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>
          </div>

          {/* Sidebar */}
          <div className="relative lg:col-span-4">
            <div className="sticky top-24 space-y-6">
              {/* Actions Card */}
              <Card className="border-primary/20 relative overflow-hidden shadow-lg">
                <div className="from-primary absolute top-0 left-0 h-1 w-full bg-gradient-to-r to-purple-600" />
                <CardContent className="space-y-6 p-6">
                  {isPastEvent ? (
                    <div className="space-y-2">
                      <h3 className="text-muted-foreground text-xl font-bold">
                        Event Ended
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        This event has ended. Check out related events below.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <h3 className="text-xl font-bold">Ready to join?</h3>
                        <p className="text-muted-foreground text-sm">
                          Secure your spot for this event. Registration is open
                          until seats are filled.
                        </p>
                      </div>
                      <Button
                        asChild
                        className="w-full font-semibold shadow-md"
                        size="lg"
                      >
                        <a
                          className="flex items-center justify-center gap-2"
                          href={event.registrationUrl}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          Register Now
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </>
                  )}

                  <EventShareButton
                    eventSlug={event.slug}
                    eventTitle={event.name}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Related Events */}
        {relatedEvents.length > 0 && (
          <div className="mt-20 border-t pt-10">
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight">
                Related Events
              </h2>
              <Link to="/event/list">
                <Button className="gap-1" variant="ghost">
                  View all <ArrowLeft className="h-4 w-4 rotate-180" />
                </Button>
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedEvents.map((relatedEvent) => (
                <EventCard
                  event={relatedEvent}
                  key={relatedEvent.id}
                  variant="grid"
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
