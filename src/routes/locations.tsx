import { createFileRoute } from "@tanstack/react-router";

import { LocationsPage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/locations")({
  component: LocationsPage,
  head: () => createPageHead(
    "Campus locations",
    "Maintain the school buildings, floors, and rooms available in facility issue reports.",
  ),
});