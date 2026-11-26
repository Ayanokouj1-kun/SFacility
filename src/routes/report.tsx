import { createFileRoute } from "@tanstack/react-router";

import { ReportFormPage } from "@/components/reporter-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/report")({
  component: ReportFormPage,
  head: () => createPageHead(
    "Report a facility issue",
    "Submit a school facility issue with its category, location, urgency, and an optional photo.",
  ),
});