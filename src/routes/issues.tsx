import { Outlet, createFileRoute, useChildMatches } from "@tanstack/react-router";

import { IssueListPage } from "@/components/issue-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/issues")({
  component: IssuesRouteComponent,
  head: () => createPageHead(
    "Issue reports",
    "Search, review, and manage school facility reports, their priority, assignments, and status.",
  ),
});

function IssuesRouteComponent() {
  const childMatches = useChildMatches();
  return childMatches.length > 0 ? <Outlet /> : <IssueListPage />;
}
