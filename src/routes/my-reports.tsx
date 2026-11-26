import { createFileRoute } from "@tanstack/react-router";

import { MyReportsPage } from "@/components/reporter-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/my-reports")({
  component: MyReportsPage,
  head: () => createPageHead(
    "My facility reports",
    "Track your submitted facility requests, assignment details, work status, resolution, and feedback.",
  ),
});