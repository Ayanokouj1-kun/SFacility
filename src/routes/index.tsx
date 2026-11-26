import { createFileRoute } from "@tanstack/react-router";

import { DashboardPage } from "@/components/dashboard-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/")({
  component: DashboardPage,
  head: () => createPageHead(
    "Facility operations dashboard",
    "Monitor school facility issues, personnel assignments, and work status across the campus.",
  ),
});
