import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  approveTestimonial,
  rejectTestimonial,
  submitTestimonialFromFormData,
  unpublishTestimonial,
} from "@/lib/actions/testimonials";

export const submitTestimonialFn = createServerFn({ method: "POST" })
  .validator((data) => {
    if (!(data instanceof FormData)) {
      throw new Error("Expected FormData");
    }
    return data;
  })
  .handler(async ({ data }) => submitTestimonialFromFormData(data));

const TestimonialIdSchema = z.object({
  id: z.string().uuid(),
});

export const approveTestimonialFn = createServerFn({ method: "POST" })
  .validator(TestimonialIdSchema)
  .handler(async ({ data }) => approveTestimonial(data.id));

export const rejectTestimonialFn = createServerFn({ method: "POST" })
  .validator(TestimonialIdSchema)
  .handler(async ({ data }) => rejectTestimonial(data.id));

export const unpublishTestimonialFn = createServerFn({ method: "POST" })
  .validator(TestimonialIdSchema)
  .handler(async ({ data }) => unpublishTestimonial(data.id));
