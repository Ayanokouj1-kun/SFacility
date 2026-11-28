import { createFileRoute } from "@tanstack/react-router";

import { SystemLogsPage } from "@/components/admin-pages";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/logs")({
  component: SystemLogsPage,
  head: () => createPageHead(
    "System Logs",
    "Review chronological audit logs of authentication, issue reports, matching assignments, and configuration changes.",
  ),
});
