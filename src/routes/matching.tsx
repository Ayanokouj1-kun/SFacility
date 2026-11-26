import { createFileRoute } from "@tanstack/react-router";

import { MatchingPage } from "@/components/issue-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/matching")({
  component: MatchingPage,
  head: () => createPageHead(
    "Personnel match recommendations",
    "Compare explainable personnel recommendations by expertise, availability, workload, and campus location.",
  ),
});