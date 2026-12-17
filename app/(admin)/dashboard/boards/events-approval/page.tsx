import type { getPendingEvents } from "@/lib/actions/events";
import { PendingEventsTable } from "./components/pending-events-table";

type PendingEventsResult = Awaited<ReturnType<typeof getPendingEvents>>;

export interface EventsApprovalBoardProps {
  error?: PendingEventsResult["error"];
  events: PendingEventsResult["events"];
}

export default function EventsApprovalPage({
  events,
  error,
}: EventsApprovalBoardProps) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="text-destructive">Failed to load pending events</div>
        <div className="text-muted-foreground mt-1 text-sm">{error}</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PendingEventsTable events={events} />
    </div>
  );
}
