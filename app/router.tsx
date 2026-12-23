import { createRouter } from "@tanstack/react-router";
import { DefaultRouteError } from "@/components/errors/default-route-error";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
    // Preload a route's code and loaders on link hover/touch. The root
    // beforeLoad reuses the current user and locale (see app/routes/__root.tsx),
    // so a preload costs only the target route's own loaders.
    defaultPreload: "intent",
    defaultErrorComponent: DefaultRouteError,
    defaultOnCatch: (error, _errorInfo) => {
      console.error("Router error:", error);
    },
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
