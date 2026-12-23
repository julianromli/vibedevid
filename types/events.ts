export type EventCategory = "workshop" | "meetup" | "conference" | "hackathon";
export type EventLocationType = "online" | "offline" | "hybrid";
export type EventStatus = "upcoming" | "ongoing" | "past";

export interface AIEvent {
  category: EventCategory;
  coverImage: string;
  date: string;
  description: string;
  endDate?: string;
  endTime?: string;
  id: string;
  locationDetail: string;
  locationType: EventLocationType;
  name: string;
  organizer: string;
  registrationUrl: string;
  slug: string;
  status: EventStatus;
  time: string;
}

/** What a member submits; the server sets slug, status and moderation fields. */
export type EventFormData = Omit<
  AIEvent,
  "id" | "endDate" | "endTime" | "slug" | "status"
>;
