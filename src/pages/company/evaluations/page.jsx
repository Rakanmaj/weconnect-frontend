import Link from "@/router";
import { ActionCount, usePendingActions } from "@/components/layout/action-indicators";
import { ClipboardCheck } from "lucide-react";
import { AuthError } from "@/lib/auth";
import { PageHeader } from "@/components/ui/common";
import { ResponsiveDataView } from "@/components/ui/responsive-data-view";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badges";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { LoadingProfile } from "@/components/account/profile-tools";
import { useCompanyMatchPool } from "@/lib/company-match-pool";
import { Clock, CheckCircle2, ListChecks } from "lucide-react";

function EvaluationLink({ row }) {
  const { assignments } = usePendingActions();
  return <Link href={`/company/projects/${row.projectId}/evaluation?assignment=${row.matchId}`} className="inline-flex items-center gap-2 font-medium text-primary hover:underline">
    {row.project}<ActionCount count={assignments.get(row.matchId)}/>
  </Link>;
}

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
  {
    key: "project",
    header: "Project",
    cell: row => <EvaluationLink row={row}/>,
  },
  {
    key: "status",
    header: "Status",
    cell: row => <StatusBadge status={row.status} />,
  },
  { key: "dueDate", header: "Due date", cell: row => row.dueDate },
  {
    key: "score",
    header: "Score",
    cell: row =>
      row.score ? (
        <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-emerald-800">
          {Math.round(row.score)}%
        </span>
      ) : (
        <span className="text-slate-500">—</span>
      ),
  },
];

export default function CompanyEvaluationsPage() {
  const pool = useCompanyMatchPool();
  const rows = pool.evaluable;

  const pending = rows.filter(e => e.status === "Pending").length;
  const completed = rows.filter(e => e.status === "Completed").length;

  if (pool.loading) return <LoadingProfile error={pool.error} />;

  return (
    <>
      <PageHeader title="Evaluations" description="Accepted developers on your projects — open a project to score delivery." />
      <AuthError message={pool.error} />

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <StatCard label="In evaluation" value={rows.length} icon={ListChecks} accent="primary" />
        <StatCard label="Pending review" value={pending} icon={Clock} accent="warning" />
        <StatCard label="Completed" value={completed} icon={CheckCircle2} accent="success" />
      </div>

      <ResponsiveDataView
        data={rows}
        columns={columns}
        searchKeys={["status"]}
        searchPlaceholder="Search evaluations..."
        getRowId={row => row.id}
        emptyState={{
          icon: ClipboardCheck,
          title: "No evaluations yet",
          description: "When developers accept and submit milestone work, evaluation rows appear here.",
          action: (
            <Button asChild size="sm">
              <Link href="/company/projects">View projects</Link>
            </Button>
          ),
        }}
      />
    </>
  );
}