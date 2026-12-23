import type { AnyRouteMatch } from "@tanstack/react-router";
import { rootRouteId, useRouteContext } from "@tanstack/react-router";
import type { User } from "@/types/homepage";

/**
 * The user the root route already resolved, or `undefined` when it must be
 * fetched again.
 *
 * Client navigations and preloads reuse the root match's context (filled by
 * SSR, then by the last fetch). `router.invalidate()` marks the root match
 * `invalid`: that is the app's "auth or profile changed" signal, so the user
 * is fetched again. Sign-out and the profile edit dialog call it; sign-in and
 * username claim do full page loads, which start from SSR.
 */
export function reusableCurrentUser(
  matches: readonly AnyRouteMatch[]
): User | null | undefined {
  const rootMatch = matches.find((match) => match.routeId === rootRouteId);
  if (!rootMatch || rootMatch.invalid) {
    return undefined;
  }
  const context = rootMatch.context as { currentUser?: User | null };
  return context.currentUser;
}

/**
 * Read the authenticated user from the root route context.
 *
 * The root route's `beforeLoad` resolves the current user (see
 * app/routes/__root.tsx) so every route and component can read it without
 * an extra client fetch.
 */
export function useCurrentUser(): User | null {
  const context = useRouteContext({ from: "__root__" }) as {
    currentUser?: User | null;
  };
  return context.currentUser ?? null;
}
