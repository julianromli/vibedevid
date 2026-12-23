import { z } from "zod";
import { DASHBOARD_TAB_VALUES } from "@/lib/admin/dashboard-tabs";

/** Date ranges the overview and analytics boards offer. */
export const DASHBOARD_DAY_RANGES = [7, 30, 90] as const;
export const DEFAULT_DASHBOARD_DAYS = 30;

/** The day range a date-range Select value names, if it is one. */
export function toDayRange(
  value: string
): (typeof DASHBOARD_DAY_RANGES)[number] | undefined {
  return DASHBOARD_DAY_RANGES.find((range) => String(range) === value);
}

/**
 * `status` means something different on each board; every board's values are
 * accepted here and each board's loader narrows to its own (see
 * dashboard-data.ts). "all" is the testimonials board's "show everything".
 */
const DASHBOARD_STATUS_VALUES = [
  "all",
  // projects
  "featured",
  "regular",
  // blog
  "draft",
  "published",
  "archived",
  // users
  "active",
  "suspended",
  // comments and testimonials
  "pending",
  "reviewed",
  "dismissed",
  "approved",
  "rejected",
] as const;

/**
 * Dashboard URL state. Invalid values fall back to "unset" (`.catch`) rather
 * than erroring, and defaults are applied where the value is read, so links
 * that spread the current search do not write defaults into the URL.
 */
export const dashboardSearchSchema = z.object({
  tab: z.enum(DASHBOARD_TAB_VALUES).optional().catch(undefined),
  search: z.string().trim().min(1).optional().catch(undefined),
  role: z.enum(["admin", "moderator", "user"]).optional().catch(undefined),
  status: z.enum(DASHBOARD_STATUS_VALUES).optional().catch(undefined),
  category: z.string().min(1).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  days: z.coerce
    .number()
    .pipe(z.literal(DASHBOARD_DAY_RANGES))
    .optional()
    .catch(undefined),
});

export type DashboardSearch = z.output<typeof dashboardSearchSchema>;
