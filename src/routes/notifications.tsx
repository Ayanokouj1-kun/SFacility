import { createFileRoute } from "@tanstack/react-router";

import { NotificationsPage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
  head: () => createPageHead(
    "FacilityCare notifications",
    "Review recent facility report submissions, assignments, work updates, and resolutions.",
  ),
});