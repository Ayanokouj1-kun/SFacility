import { createFileRoute } from "@tanstack/react-router";

import { IssueAssignmentsPage } from "@/components/issue-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/assignments")({
  component: IssueAssignmentsPage,
  head: () =>
    createPageHead(
      "Issue assignments",
      "Monitor all assigned and in-progress facility reports, their personnel, SLA status, and work progress.",
    ),
});
