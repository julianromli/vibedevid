import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  VibeVideoIdSchema,
  VibeVideoInputSchema,
  VibeVideoUpdateSchema,
} from "@/lib/actions/admin/schemas";
import {
  createVibeVideo as createVibeVideoAction,
  deleteVibeVideo as deleteVibeVideoAction,
  updateVibeVideo as updateVibeVideoAction,
} from "@/lib/actions/admin/vibe-videos";

export const createVibeVideoFn = createServerFn({ method: "POST" })
  .validator(VibeVideoInputSchema)
  .handler(async ({ data }) => createVibeVideoAction(data));

export const updateVibeVideoFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: VibeVideoIdSchema, patch: VibeVideoUpdateSchema }))
  .handler(async ({ data }) => updateVibeVideoAction(data.id, data.patch));

export const deleteVibeVideoFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: VibeVideoIdSchema }))
  .handler(async ({ data }) => deleteVibeVideoAction(data.id));
