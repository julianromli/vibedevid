"use client";

import { Link } from "@tanstack/react-router";
import { Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { SubmitEventModal } from "@/components/event/submit-event-modal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { User } from "@/types/homepage";

interface SubmitEventSectionProps {
  isLoggedIn: boolean;
  user: User | null;
}

export function SubmitEventSection({
  isLoggedIn,
  user,
}: SubmitEventSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);

  // Determine auth ready state - if we have props passed down, we consider auth "ready"
  // For the purpose of this section, we just rely on the passed props
  const authReady = true;

  const handleSubmitClick = () => {
    if (!(isLoggedIn && user?.id)) {
      return;
    }
    setModalOpen(true);
  };

  return (
    <section className="relative py-16">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <div className="bg-card rounded-lg border p-8 shadow-sm">
          <h2 className="mb-4 text-3xl font-bold">Punya Event AI?</h2>
          <p className="text-muted-foreground mb-6 text-lg">
            Bagikan event AI kamu dengan komunitas! Submit event kamu dan
            jangkau lebih banyak peserta.
          </p>

          {authReady ? (
            isLoggedIn && user?.id ? (
              <>
                <Button className="gap-2" onClick={handleSubmitClick} size="lg">
                  <Plus className="h-5 w-5" />
                  Submit Event
                </Button>

                <SubmitEventModal
                  onOpenChange={setModalOpen}
                  open={modalOpen}
                  userId={user.id}
                />
              </>
            ) : (
              <div className="space-y-4">
                <p className="text-muted-foreground text-sm">
                  Silakan login terlebih dahulu untuk submit event
                </p>
                <Button asChild size="lg">
                  <Link to="/user/auth">Login</Link>
                </Button>
              </div>
            )
          ) : (
            // Loading state - shouldn't really be hit now as we assume ready from props
            <div className="flex flex-col items-center gap-4">
              <Skeleton className="h-11 w-40" />
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Checking login status...</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
