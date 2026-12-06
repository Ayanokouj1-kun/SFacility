import { Outlet, createFileRoute, useChildMatches } from "@tanstack/react-router";

import { PersonnelPage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/personnel")({
  component: PersonnelRouteComponent,
  head: () => createPageHead(
    "Maintenance personnel",
    "Manage school maintenance skills, availability, assignments, and active workload.",
  ),
});

function PersonnelRouteComponent() {
  const childMatches = useChildMatches();
  return childMatches.length > 0 ? <Outlet /> : <PersonnelPage />;
}
