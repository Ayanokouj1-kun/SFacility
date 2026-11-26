import { createFileRoute } from "@tanstack/react-router";

import { IssueDetailPage } from "@/components/issue-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/issues/$issueId")({
  component: IssueDetails,
  head: () => createPageHead(
    "Facility issue details",
    "Review a facility issue report, its assignment, progress timeline, resolution, and reporter feedback.",
  ),
});

function IssueDetails() {
  const { issueId } = Route.useParams();
  return <IssueDetailPage issueId={issueId} />;
}