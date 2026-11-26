import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches every role workspace and detail page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const paths = [
      "/",
      "/issues",
      "/matching",
      "/personnel",
      "/locations",
      "/analytics",
      "/users",
      "/settings",
      "/my-reports",
      "/report",
      "/tasks",
      "/notifications",
      "/issues/FC-2026-001",
      "/personnel/PER-001",
    ] as const;

    for (const path of paths) {
      const matches = router.matchRoutes(path);
      const routeId = matches.at(-1)?.routeId;
      expect(routeId, `route for ${path}`).not.toBe(rootRouteId);
      if (path === "/issues" || path === "/personnel") {
        expect(routeId).toBe(path);
      }
    }
  });
});
