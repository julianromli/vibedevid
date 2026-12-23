import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { isValidSlug } from "@/lib/slug";

/** The project's id, or null for an invalid or unknown slug. DB errors throw. */
export async function getProjectIdBySlug(slug: string): Promise<number | null> {
  if (!(slug && isValidSlug(slug))) {
    return null;
  }

  const [row] = await getDb()
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  return row?.id ?? null;
}
