import { createFileRoute } from "@tanstack/react-router";

import { AnalyticsPage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/analytics")({
  component: AnalyticsPage,
  head: () => createPageHead(
    "Facility reports and analytics",
    "Explore school issue categories, campus trends, resolution times, and maintenance team activity.",
  ),
});