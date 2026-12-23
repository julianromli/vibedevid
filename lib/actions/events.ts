import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { toEventDto } from "@/lib/db/mappers";
import { events } from "@/lib/db/schema";
import { mutationBlockReason } from "@/lib/server/account-status";
import { requireStaffUser, requireUser } from "@/lib/server/auth";
import { insertWithUniqueSlug, slugifyTitle } from "@/lib/slug";
import type { EventFormData } from "@/types/events";

/**
 * Store a submitted event for moderation. `formData` has already been
 * validated by EventSubmissionSchema (submitEventFn).
 */
export async function submitEvent(formData: EventFormData) {
  try {
    const user = await requireUser();
    const blocked = await mutationBlockReason(user.id);
    if (blocked) {
      return { success: false, error: blocked };
    }
    const db = getDb();

    const { slug } = await insertWithUniqueSlug(
      slugifyTitle(formData.name),
      (candidateSlug) =>
        db.insert(events).values({
          slug: candidateSlug,
          name: formData.name,
          date: formData.date,
          time: formData.time,
          locationType: formData.locationType,
          locationDetail: formData.locationDetail,
          description: formData.description,
          organizer: formData.organizer,
          registrationUrl: formData.registrationUrl,
          coverImage: formData.coverImage,
          category: formData.category,
          status: "upcoming",
          approved: false,
          submittedBy: user.id,
        })
    );

    return { success: true, slug };
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return {
        success: false,
        error: "You must be logged in to submit an event",
      };
    }
    console.error("Unexpected error submitting event:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

export async function getPendingEvents() {
  try {
    // requireStaffUser throws when the caller is not staff; report that as
    // "Unauthorized" instead of the generic error below.
    if (!(await requireStaffUser().catch(() => null))) {
      return { events: [], error: "Unauthorized" };
    }

    const db = getDb();
    const rows = await db
      .select()
      .from(events)
      .where(eq(events.approved, false))
      .orderBy(desc(events.createdAt));

    return { events: rows.map(toEventDto) };
  } catch (error) {
    console.error("Unexpected error fetching pending events:", error);
    return { events: [], error: "An unexpected error occurred" };
  }
}

/** `eventId` is checked to be a UUID by approveEventFn. */
export async function approveEvent(eventId: string) {
  try {
    if (!(await requireStaffUser().catch(() => null))) {
      return { success: false, error: "Unauthorized" };
    }

    const db = getDb();
    const updatedRows = await db
      .update(events)
      .set({ approved: true, updatedAt: new Date() })
      .where(eq(events.id, eventId))
      .returning({ id: events.id });

    if (!updatedRows.length) {
      return { success: false, error: "Event could not be approved" };
    }

    return { success: true };
  } catch (error) {
    console.error("Unexpected error approving event:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}

/** `eventId` is checked to be a UUID by rejectEventFn. */
export async function rejectEvent(eventId: string) {
  try {
    if (!(await requireStaffUser().catch(() => null))) {
      return { success: false, error: "Unauthorized" };
    }

    const db = getDb();
    const deletedRows = await db
      .delete(events)
      .where(eq(events.id, eventId))
      .returning({ id: events.id });

    if (!deletedRows.length) {
      return { success: false, error: "Event could not be rejected" };
    }

    return { success: true };
  } catch (error) {
    console.error("Unexpected error rejecting event:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}
