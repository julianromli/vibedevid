"use client";

import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { SubmitEventModal } from "@/components/event/submit-event-modal";
import { Button } from "@/components/ui/button";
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

          {isLoggedIn && user?.id ? (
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
          )}
        </div>
      </div>
    </section>
  );
}
