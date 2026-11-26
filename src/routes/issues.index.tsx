import { createFileRoute } from "@tanstack/react-router";

import { IssueListPage } from "@/components/issue-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/issues/")({
  component: IssueListPage,
  head: () => createPageHead(
    "Issue reports",
    "Search, review, and manage school facility reports, their priority, assignments, and status.",
  ),
});