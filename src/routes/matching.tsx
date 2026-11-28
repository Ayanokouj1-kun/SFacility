import { createFileRoute } from "@tanstack/react-router";

import { MatchingPage } from "@/components/issue-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/matching")({
  validateSearch: (search: Record<string, unknown>): { issueId?: string } => {
    const raw = search["issueId"];
    return typeof raw === "string" && raw.trim() ? { issueId: raw } : {};
  },
  component: MatchingRoutePage,
  head: () => createPageHead(
    "Personnel match recommendations",
    "Compare explainable personnel recommendations by expertise, availability, workload, campus location, and track record.",
  ),
});

function MatchingRoutePage() {
  const { issueId } = Route.useSearch();
  return <MatchingPage {...(issueId ? { initialIssueId: issueId } : {})} />;
}
