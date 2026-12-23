import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { updateUserProfile as updateUserProfileAction } from "@/lib/actions/user";
import { getCurrentUser } from "@/lib/server/auth";

const updateProfileSchema = z.object({
  currentUsername: z.string().min(1),
  profileData: z.object({
    username: z.string().min(1),
    displayName: z.string(),
    bio: z.string(),
    avatar_url: z.string(),
    location: z.string(),
    website: z.string(),
    github_url: z.string(),
    x_url: z.string(),
    instagram_url: z.string(),
    threads_url: z.string(),
    twitter_url: z.string().optional(),
  }),
});

export const updateUserProfileFn = createServerFn({ method: "POST" })
  .validator(updateProfileSchema)
  .handler(async ({ data }) =>
    updateUserProfileAction(data.currentUsername, data.profileData)
  );

/**
 * Fetch the authenticated user's profile (or null). Safe to call from the
 * client; auth is resolved server-side from the request cookies.
 */
export const getCurrentUserFn = createServerFn({ method: "GET" }).handler(
  async () => {
    try {
      return await getCurrentUser();
    } catch (error) {
      // The root route calls this on every page; a failed lookup should
      // render the page signed out rather than error.
      console.error("Error fetching current user:", error);
      return null;
    }
  }
);
