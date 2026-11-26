import { createFileRoute } from "@tanstack/react-router";

import { UsersPage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/users")({
  component: UsersPage,
  head: () => createPageHead(
    "Demo user accounts",
    "Manage the student, teacher, maintenance, and administrator accounts used in the FacilityCare demonstration.",
  ),
});