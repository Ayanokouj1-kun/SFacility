import { createFileRoute } from "@tanstack/react-router";

import { SettingsPage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
  head: () => createPageHead(
    "FacilityCare settings",
    "Configure the school profile, issue categories, and notification preferences for the demo workspace.",
  ),
});