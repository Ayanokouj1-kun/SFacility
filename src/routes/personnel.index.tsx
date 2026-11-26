import { createFileRoute } from "@tanstack/react-router";

import { PersonnelPage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/personnel/")({
  component: PersonnelPage,
  head: () => createPageHead(
    "Maintenance personnel",
    "Manage school maintenance skills, availability, assignments, and active workload.",
  ),
});