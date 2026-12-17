"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTestimonialForm } from "@/hooks/use-testimonial-form";
import { submitTestimonialFn } from "@/lib/actions/testimonials.functions";
import { compressImageFile } from "@/lib/image-compression";
import { TESTIMONIAL_BODY_MAX } from "@/lib/testimonial-form-utils";
import { cn } from "@/lib/utils";

export function TestimonialForm() {
  const { t } = useTranslation("testimonialSubmit");
  const { formData, avatar, errors, setField, setAvatarFile, validateForm } =
    useTestimonialForm();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fileInputId = useId();
  const honeypotId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!avatar) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(avatar);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  async function handleAvatarChange(file: File | null) {
    if (!file) {
      setAvatarFile(null);
      return;
    }
    const compressed = await compressImageFile(file, { maxDimension: 512 });
    setAvatarFile(compressed);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setSubmitError(null);
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("fullName", formData.fullName);
      payload.append("role", formData.role);
      payload.append("body", formData.body);
      payload.append("website", formData.honeypot);
      if (avatar) {
        payload.append("avatar", avatar);
      }

      const result = await submitTestimonialFn({ data: payload });
      if (!result.success) {
        setSubmitError(result.error || t("errorGeneric"));
        return;
      }
      setSubmitted(true);
    } catch {
      setSubmitError(t("errorGeneric"));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        className="bg-background rounded-2xl border p-8 text-center"
        role="status"
      >
        <h2 className="text-2xl font-semibold tracking-tight text-balance">
          {t("thanksTitle")}
        </h2>
        <p className="text-muted-foreground mt-2 text-pretty">
          {t("thanksBody")}
        </p>
      </div>
    );
  }

  return (
    <form className="space-y-6" noValidate onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="fullName">{t("fullName")}</Label>
        <Input
          aria-describedby={errors.fullName ? "fullName-error" : undefined}
          aria-invalid={errors.fullName ? true : undefined}
          autoComplete="name"
          id="fullName"
          name="fullName"
          onChange={(event) => setField("fullName", event.target.value)}
          placeholder={t("fullNamePlaceholder")}
          type="text"
          value={formData.fullName}
        />
        {errors.fullName ? (
          <p
            className="text-destructive text-sm"
            id="fullName-error"
            role="alert"
          >
            {errors.fullName}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="role">{t("role")}</Label>
        <Input
          aria-describedby={errors.role ? "role-error" : undefined}
          aria-invalid={errors.role ? true : undefined}
          autoComplete="organization-title"
          id="role"
          name="role"
          onChange={(event) => setField("role", event.target.value)}
          placeholder={t("rolePlaceholder")}
          type="text"
          value={formData.role}
        />
        {errors.role ? (
          <p className="text-destructive text-sm" id="role-error" role="alert">
            {errors.role}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="body">{t("body")}</Label>
        <Textarea
          aria-describedby={errors.body ? "body-error" : "body-count"}
          aria-invalid={errors.body ? true : undefined}
          className="min-h-32"
          id="body"
          maxLength={TESTIMONIAL_BODY_MAX}
          name="body"
          onChange={(event) => setField("body", event.target.value)}
          placeholder={t("bodyPlaceholder")}
          value={formData.body}
        />
        <p
          className="text-muted-foreground text-xs tabular-nums"
          id="body-count"
        >
          {formData.body.length}/{TESTIMONIAL_BODY_MAX}
        </p>
        {errors.body ? (
          <p className="text-destructive text-sm" id="body-error" role="alert">
            {errors.body}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor={fileInputId}>{t("avatar")}</Label>
        <p className="text-muted-foreground text-sm" id="avatar-hint">
          {t("avatarHint")}
        </p>
        <div className="flex items-center gap-4">
          <div className="bg-muted size-16 overflow-hidden rounded-full outline -outline-offset-1 outline-black/8 dark:outline-white/8">
            {previewUrl ? (
              <img
                alt=""
                className="size-full object-cover"
                height={64}
                src={previewUrl}
                width={64}
              />
            ) : null}
          </div>
          <Button
            className="transition-transform active:scale-[0.98]"
            onClick={() => fileInputRef.current?.click()}
            type="button"
            variant="outline"
          >
            {avatar ? t("changePhoto") : t("choosePhoto")}
          </Button>
          <input
            accept="image/jpeg,image/png,image/webp"
            aria-describedby={
              errors.avatar ? "avatar-error avatar-hint" : "avatar-hint"
            }
            aria-invalid={errors.avatar ? true : undefined}
            className="sr-only"
            id={fileInputId}
            name="avatar"
            onChange={(event) =>
              void handleAvatarChange(event.target.files?.[0] ?? null)
            }
            ref={fileInputRef}
            type="file"
          />
        </div>
        {errors.avatar ? (
          <p
            className="text-destructive text-sm"
            id="avatar-error"
            role="alert"
          >
            {errors.avatar}
          </p>
        ) : null}
      </div>

      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label htmlFor={honeypotId}>Website</label>
        <input
          autoComplete="off"
          id={honeypotId}
          name="website"
          onChange={(event) => setField("honeypot", event.target.value)}
          tabIndex={-1}
          type="text"
          value={formData.honeypot}
        />
      </div>

      {submitError ? (
        <p className="text-destructive text-sm" role="alert">
          {submitError}
        </p>
      ) : null}

      <Button
        className={cn("w-full transition-transform active:scale-[0.98]")}
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
