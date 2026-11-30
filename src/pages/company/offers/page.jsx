import Link from "@/router";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/ui/common";
import { ResponsiveDataView } from "@/components/ui/responsive-data-view";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badges";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { useAuth } from "@/lib/auth";
import { canUseCompanyPath } from "@/lib/company-access";
import { useResource } from "@/lib/api";
import { LoadingProfile } from "@/components/account/profile-tools";
import { FilePen, CheckCircle2 } from "lucide-react";

export default function CompanyOffersPage() {
  const { user } = useAuth();
  const hires = useResource("/company/projects/hires");

  const offers = (hires.data?.items ?? []).map(hire => ({
    id: hire.id,
    developer: {
      id: hire.developer_id,
      name: `${hire.first_name || ""} ${hire.last_name || ""}`.trim(),
    },
    role: hire.title || "Role on project",
    salary: hire.salary != null ? `$${Number(hire.salary).toLocaleString()}` : "—",
    status: "Accepted",
    sentDate: hire.created_at?.slice(0, 10) || "—",
    expires: "—",
  }));

  if (!hires.data && !hires.error) return <LoadingProfile />;

  const pending = offers.filter(o => o.status === "Pending" || o.status === "Draft").length;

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
    { key: "salary", header: "Compensation", cell: row => <span className="font-medium tabular-nums">{row.salary}</span> },
    {
      key: "status",
      header: "Status",
      cell: row => <StatusBadge status={row.status} />,
    },
    { key: "sentDate", header: "Recorded", cell: row => row.sentDate },
    { key: "expires", header: "Expires", cell: row => row.expires },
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
        title="Offers"
        description="Hire records with compensation — create hires from project decision screens."
        action={
          canUseCompanyPath(user, "/company/payments") && (
            <Button variant="secondary" asChild className="min-h-11">
              <Link href="/company/payments">Payments</Link>
            </Button>
          )
        }
      />

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <StatCard label="Hire records" value={offers.length} icon={FileText} accent="primary" />
        <StatCard label="Awaiting" value={pending} icon={FilePen} accent="warning" />
        <StatCard label="Accepted" value={offers.filter(o => o.status === "Accepted").length} icon={CheckCircle2} accent="success" />
      </div>

      <ResponsiveDataView
        data={offers}
        columns={columns}
        searchKeys={["role", "status"]}
        searchPlaceholder="Search offers..."
        getRowId={row => row.id}
        emptyState={{
          icon: FileText,
          title: "No hire offers yet",
          description: "Record a hire from a paid project decision to see compensation here.",
          action: (
            <Button asChild size="sm">
              <Link href="/company/projects">Open projects</Link>
            </Button>
          ),
        }}
      />
    </>
  );
}