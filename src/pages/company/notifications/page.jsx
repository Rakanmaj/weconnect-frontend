import { Bell } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/common";

export default function CompanyNotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" description="Stay updated on projects, hiring, and payments." />
      <EmptyState
        icon={Bell}
        title="No notifications yet"
        description="In-app notifications for project activity will appear here as they are enabled."
        className="max-w-2xl border-slate-200 bg-white shadow-sm"
      />
    </>
  );
}