import { useState } from "react";
import { validateEventForm } from "@/lib/event-form-utils";
import type { EventFormData } from "@/types/events";

/** Any value an `EventFormData` field can hold. */
type EventFormFieldValue = EventFormData[keyof EventFormData];

export interface UseEventFormReturn {
  errors: Record<string, string>;
  formData: Partial<EventFormData>;
  resetForm: () => void;
  setField: (field: keyof EventFormData, value: EventFormFieldValue) => void;
  validateForm: () => boolean;
}

export function useEventForm(): UseEventFormReturn {
  const [formData, setFormData] = useState<Partial<EventFormData>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = (field: keyof EventFormData, value: EventFormFieldValue) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    }
  };

  const validateForm = (): boolean => {
    const validation = validateEventForm(formData);
    setErrors(validation.errors);
    return validation.isValid;
  };

  const resetForm = () => {
    setFormData({});
    setErrors({});
  };

  return {
    formData,
    errors,
    setField,
    validateForm,
    resetForm,
  };
}
