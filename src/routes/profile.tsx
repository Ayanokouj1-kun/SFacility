import { createFileRoute } from "@tanstack/react-router";

import { MyProfilePage } from "@/components/profile-page";
import { createPageHead } from "@/lib/page-metadata";

export const Route = createFileRoute("/profile")({
  component: MyProfilePage,
  head: () =>
    createPageHead(
      "My Profile",
      "View and update your account profile photo and personal information.",
    ),
});
