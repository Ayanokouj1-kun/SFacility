import { createFileRoute } from "@tanstack/react-router";

import { PersonnelProfilePage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/personnel/$personId")({
  component: PersonnelProfile,
  head: () => createPageHead(
    "Personnel profile",
    "Review a maintenance team member’s qualifications, workload, and assignment history.",
  ),
});

function PersonnelProfile() {
  const { personId } = Route.useParams();
  return <PersonnelProfilePage personId={personId} />;
}