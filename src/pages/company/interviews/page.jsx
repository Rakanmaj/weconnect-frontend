import Link from "@/router";
import { CalendarClock } from "lucide-react";
import { PageHeader } from "@/components/ui/common";
import { ResponsiveDataView } from "@/components/ui/responsive-data-view";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badges";
import { Button } from "@/components/ui/button";
import { useCompanyMatchPool } from "@/lib/company-match-pool";
import { LoadingProfile } from "@/components/account/profile-tools";

const interviewStatuses = new Set(["accepted", "selected"]);

export default function CompanyInterviewsPage() {
  const pool = useCompanyMatchPool();

  const interviews = pool.matches
    .filter(m => interviewStatuses.has((m.status || "").toLowerCase()))
    .map(m => ({
      id: m.id,
      developer: { id: m.developer_id, name: `${m.first_name || ""} ${m.last_name || ""}`.trim() },
      role: m.career_path || "Developer",
      date: "—",
      time: "—",
      type: "Project delivery",
      status: m.status === "selected" ? "Scheduled" : "Pending Response",
    }));

  if (pool.loading) return <LoadingProfile error={pool.error} />;

  const columns = [
    {
      key: "developer",
      header: "Developer",
      cell: row => (
        <div className="flex items-center gap-2">
          <Avatar name={row.developer.name} size="sm" />
          <span className="font-medium">{row.developer.name}</span>
        </div>
      ),
    },
    { key: "role", header: "Role", cell: row => row.role },
    { key: "date", header: "Date", cell: row => row.date },
    { key: "time", header: "Time", cell: row => row.time },
    { key: "type", header: "Type", cell: row => row.type },
    {
      key: "status",
      header: "Status",
      cell: row => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      mobile: false,
      cell: row => (
        <Button size="sm" variant="secondary" asChild className="min-h-9">
          <Link href={`/company/talent/${row.developer.id}`}>View candidate</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Interviews"
        description="Developers ready for hiring conversations after delivery milestones."
        action={
          <Button asChild className="min-h-11">
            <Link href="/company/offers">Offers</Link>
          </Button>
        }
      />
      <ResponsiveDataView
        data={interviews}
        columns={columns}
        searchKeys={["role", "status", "type"]}
        searchPlaceholder="Search interviews..."
        getRowId={row => row.id}
        emptyState={{
          icon: CalendarClock,
          title: "No interview-ready candidates",
          description: "When developers accept project work and you advance them to hiring, they appear here.",
          action: (
            <Button asChild size="sm">
              <Link href="/company/hiring">View hiring pipeline</Link>
            </Button>
          ),
        }}
      />
    </>
  );
}