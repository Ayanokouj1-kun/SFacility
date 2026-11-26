import { createFileRoute } from "@tanstack/react-router";

import { TasksPage } from "@/components/maintenance-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/tasks")({
  component: TasksPage,
  head: () => createPageHead(
    "Assigned maintenance tasks",
    "Review your assigned facility issues, update work progress, and document completed repairs.",
  ),
});