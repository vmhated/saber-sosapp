import { createFileRoute } from "@tanstack/react-router";
import { AdminCMSLayout } from "@/components/admin/CMSLayout";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminCMSLayout,
});
