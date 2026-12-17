"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CoverImageUploader } from "@/components/event/cover-image-uploader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useEventForm } from "@/hooks/use-event-form";
import { submitEventFn } from "@/lib/actions/events.functions";
import { useRouter } from "@/lib/navigation";
import type { EventFormData } from "@/types/events";

interface SubmitEventModalProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  userId: string;
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-destructive text-sm">{message}</p> : null;
}

export function SubmitEventModal({
  open,
  onOpenChange,
  userId,
}: SubmitEventModalProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { formData, errors, setField, validateForm, resetForm } = useEventForm({
    userId,
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitEventFn({ data: formData as EventFormData });

      if (result.success) {
        toast.success(
          "Event berhasil disubmit! 🎉 Menunggu persetujuan admin."
        );
        onOpenChange(false);
        resetForm();
        router.navigate({ to: "/event/list" });
      } else {
        toast.error(result.error || "Gagal submit event. Silakan coba lagi.");
      }
    } catch (error) {
      console.error("Submit event error:", error);
      toast.error("Terjadi kesalahan saat submit event. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isSubmitting;

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submit Event AI</DialogTitle>
          <DialogDescription>
            Kirimkan event AI kamu untuk ditampilkan di platform. Event akan
            direview oleh admin sebelum dipublikasikan.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-6" onSubmit={onSubmit}>
          {/* Event Name */}
          <div className="space-y-2">
            <Label className="form-label-enhanced" htmlFor="name">
              Nama Event *
            </Label>
            <Input
              className="form-input-enhanced"
              disabled={isLoading}
              id="name"
              onChange={(e) => setField("name", e.target.value)}
              placeholder="Contoh: AI Workshop Jakarta 2024"
              value={formData.name || ""}
            />
            <FieldError message={errors.name} />
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="form-label-enhanced" htmlFor="date">
                Tanggal *
              </Label>
              <Input
                className="form-input-enhanced"
                disabled={isLoading}
                id="date"
                onChange={(e) => setField("date", e.target.value)}
                type="date"
                value={formData.date || ""}
              />
              <FieldError message={errors.date} />
            </div>

            <div className="space-y-2">
              <Label className="form-label-enhanced" htmlFor="time">
                Waktu *
              </Label>
              <Input
                className="form-input-enhanced"
                disabled={isLoading}
                id="time"
                onChange={(e) => setField("time", e.target.value)}
                type="time"
                value={formData.time || ""}
              />
              <FieldError message={errors.time} />
            </div>
          </div>

          {/* Location Type */}
          <div className="space-y-2">
            <Label className="form-label-enhanced" htmlFor="locationType">
              Tipe Lokasi *
            </Label>
            <Select
              disabled={isLoading}
              onValueChange={(value) => setField("locationType", value)}
              value={formData.locationType || ""}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih tipe lokasi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="online">Online</SelectItem>
                <SelectItem value="offline">Offline</SelectItem>
                <SelectItem value="hybrid">Hybrid</SelectItem>
              </SelectContent>
            </Select>
            <FieldError message={errors.locationType} />
          </div>

          {/* Location Detail */}
          <div className="space-y-2">
            <Label className="form-label-enhanced" htmlFor="locationDetail">
              Detail Lokasi *
            </Label>
            <Input
              className="form-input-enhanced"
              disabled={isLoading}
              id="locationDetail"
              onChange={(e) => setField("locationDetail", e.target.value)}
              placeholder="Contoh: Zoom Meeting atau Jakarta Convention Center"
              value={formData.locationDetail || ""}
            />
            <FieldError message={errors.locationDetail} />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label className="form-label-enhanced" htmlFor="category">
              Kategori *
            </Label>
            <Select
              disabled={isLoading}
              onValueChange={(value) => setField("category", value)}
              value={formData.category || ""}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih kategori event" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="workshop">Workshop</SelectItem>
                <SelectItem value="meetup">Meetup</SelectItem>
                <SelectItem value="conference">Conference</SelectItem>
                <SelectItem value="hackathon">Hackathon</SelectItem>
              </SelectContent>
            </Select>
            <FieldError message={errors.category} />
          </div>

          {/* Organizer */}
          <div className="space-y-2">
            <Label className="form-label-enhanced" htmlFor="organizer">
              Penyelenggara *
            </Label>
            <Input
              className="form-input-enhanced"
              disabled={isLoading}
              id="organizer"
              onChange={(e) => setField("organizer", e.target.value)}
              placeholder="Contoh: AI Indonesia Community"
              value={formData.organizer || ""}
            />
            <FieldError message={errors.organizer} />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label className="form-label-enhanced" htmlFor="description">
              Deskripsi *
            </Label>
            <Textarea
              className="form-input-enhanced"
              disabled={isLoading}
              id="description"
              onChange={(e) => setField("description", e.target.value)}
              placeholder="Jelaskan tentang event ini, topik yang akan dibahas, dan apa yang akan dipelajari peserta"
              rows={4}
              value={formData.description || ""}
            />
            <FieldError message={errors.description} />
          </div>

          {/* Registration URL */}
          <div className="space-y-2">
            <Label className="form-label-enhanced" htmlFor="registrationUrl">
              URL Registrasi *
            </Label>
            <Input
              className="form-input-enhanced"
              disabled={isLoading}
              id="registrationUrl"
              onChange={(e) => setField("registrationUrl", e.target.value)}
              placeholder="https://example.com/register"
              type="url"
              value={formData.registrationUrl || ""}
            />
            <FieldError message={errors.registrationUrl} />
          </div>

          {/* Cover Image */}
          <CoverImageUploader
            disabled={isLoading}
            onChange={(url) => setField("coverImage", url)}
            onError={(error) => {
              if (error) {
                toast.error(error);
              }
            }}
            value={formData.coverImage || ""}
          />
          <FieldError message={errors.coverImage} />

          {/* Submit Button */}
          <div className="flex justify-end gap-4">
            <Button
              disabled={isLoading}
              onClick={() => {
                onOpenChange(false);
                resetForm();
              }}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button disabled={isLoading} type="submit">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Event"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
