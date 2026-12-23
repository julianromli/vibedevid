import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { describe, expect, it, vi } from "vite-plus/test";
import { reusableCurrentUser } from "@/hooks/use-current-user";
import type { User } from "@/types/homepage";

/**
 * The root `beforeLoad` (app/routes/__root.tsx) fetches the current user only
 * when reusableCurrentUser returns undefined. These run a real router so a
 * TanStack upgrade that changes how `invalid` reaches `beforeLoad` fails here,
 * not as a stale header after sign-out.
 */
function setup() {
  let user: User | null = {
    id: "u1",
    name: "Ada",
    email: "ada@example.com",
    username: "ada",
  };
  const fetchUser = vi.fn(async () => user);

  const rootRoute = createRootRoute({
    beforeLoad: async ({ matches }) => {
      const knownUser = reusableCurrentUser(matches);
      const currentUser =
        knownUser === undefined ? await fetchUser() : knownUser;
      return { currentUser };
    },
  });
  const routeTree = rootRoute.addChildren([
    createRoute({ getParentRoute: () => rootRoute, path: "/" }),
    createRoute({ getParentRoute: () => rootRoute, path: "/a" }),
    createRoute({ getParentRoute: () => rootRoute, path: "/b" }),
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  const currentUser = () => {
    const context = router.state.matches[0]?.context as
      | { currentUser?: User | null }
      | undefined;
    return context?.currentUser;
  };

  return {
    router,
    fetchUser,
    currentUser,
    signOut: () => {
      user = null;
    },
  };
}

describe("reusableCurrentUser in the root beforeLoad", () => {
  it("fetches on the first load and reuses the user on navigation and preload", async () => {
    const { router, fetchUser, currentUser } = setup();
    await router.load();
    expect(fetchUser).toHaveBeenCalledTimes(1);

    await router.navigate({ href: "/a" });
    await router.preloadRoute({ to: "/b" });
    await router.navigate({ href: "/b" });

    expect(fetchUser).toHaveBeenCalledTimes(1);
    expect(currentUser()?.username).toBe("ada");
  });

  it("fetches again after router.invalidate() and keeps a signed-out null", async () => {
    const { router, fetchUser, currentUser, signOut } = setup();
    await router.load();

    signOut();
    await router.invalidate();
    expect(fetchUser).toHaveBeenCalledTimes(2);
    expect(currentUser()).toBeNull();

    // null is a known answer, not a reason to refetch.
    await router.navigate({ href: "/a" });
    expect(fetchUser).toHaveBeenCalledTimes(2);
    expect(currentUser()).toBeNull();
  });

  it("asks for a fetch when there is no root match yet", () => {
    expect(reusableCurrentUser([])).toBeUndefined();
  });
});
