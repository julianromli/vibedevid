import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { toEventDto } from "@/lib/db/mappers";
import { events } from "@/lib/db/schema";
import { validateEventForm } from "@/lib/event-form-utils";
import { mutationBlockReason } from "@/lib/server/account-status";
import { requireAdminOrModeratorUser, requireUser } from "@/lib/server/auth";
import { insertWithUniqueSlug, isValidSlug, slugifyTitle } from "@/lib/slug";
import type { EventFormData } from "@/types/events";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

async function checkAdminAccess() {
  try {
    await requireAdminOrModeratorUser();
    return { error: null };
  } catch {
    return { error: "Unauthorized" as const };
  }
}

export async function submitEvent(formData: EventFormData) {
  try {
    const validation = validateEventForm(formData);
    if (!validation.isValid) {
      const errorMessages = Object.values(validation.errors).join(", ");
      return { success: false, error: `Validation failed: ${errorMessages}` };
    }

    const user = await requireUser();
    const blocked = await mutationBlockReason(user.id);
    if (blocked) {
      return { success: false, error: blocked };
    }
    const db = getDb();

    // The slug comes from the client: use it only if it is already a valid
    // slug (no spaces, "/", uppercase), otherwise derive it from the name.
    // biome-ignore lint/suspicious/noUnnecessaryConditions: formData comes from the client; slug may be missing despite the type
    const clientSlug = formData.slug?.trim() ?? "";
    const baseSlug = isValidSlug(clientSlug)
      ? clientSlug
      : slugifyTitle(formData.name);

    const { slug } = await insertWithUniqueSlug(baseSlug, (candidateSlug) =>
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
function isValidUUID(str: string): boolean {
  return UUID_PATTERN.test(str);
}

export async function getPendingEvents() {
  try {
    const { error: adminError } = await checkAdminAccess();
    if (adminError) {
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

export async function approveEvent(eventId: string) {
  try {
    if (!isValidUUID(eventId)) {
      return { success: false, error: "Invalid event ID format" };
    }

    const { error: adminError } = await checkAdminAccess();
    if (adminError) {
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

export async function rejectEvent(eventId: string) {
  try {
    if (!isValidUUID(eventId)) {
      return { success: false, error: "Invalid event ID format" };
    }

    const { error: adminError } = await checkAdminAccess();
    if (adminError) {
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
