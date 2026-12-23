import type { SortBy } from "@/types/homepage";

/** A valid `?sort=` value, or undefined (the lists then sort by newest). */
export function parseSortParam(value: unknown): SortBy | undefined {
  return value === "top" || value === "newest" || value === "trending"
    ? value
    : undefined;
}
