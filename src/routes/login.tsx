import { createFileRoute } from "@tanstack/react-router";

import { LoginPage } from "@/components/login-page";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () =>
    createPageHead(
      "Login",
      "Sign in to SmartFacility with designated role credentials (System Administrator, Facility Administrator, Maintenance Personnel, Reporter).",
    ),
});
