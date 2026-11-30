import Link from "@/router";
import { Briefcase, Building2, ClipboardList, UserCheck, Users } from "lucide-react";
import { PageHeader, SectionHeader } from "@/components/ui/common";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badges";
import { LoadingProfile } from "@/components/account/profile-tools";
import { useResource } from "@/lib/api";

export default function AdminDashboardPage() {
  const { data, error } = useResource("/admin/operations/dashboard");
  if (!data) return <LoadingProfile error={error} />;

  const m = data.metrics || {};

  return (
    <>
      <PageHeader title="Platform Dashboard" description="Live counts from PostgreSQL — verifications, projects, and delivery queues." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard label="Active developers" value={(m.developers ?? 0).toLocaleString()} icon={Users} />
        <StatCard label="Verified developers" value={m.verified_developers ?? 0} icon={UserCheck} accent="teal" />
        <StatCard label="Active companies" value={m.companies ?? 0} icon={Building2} accent="navy" />
        <StatCard label="Active / matched projects" value={m.active_projects ?? 0} icon={Briefcase} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard label="Pending verifications" value={m.pending_verifications ?? 0} icon={ClipboardList} accent="primary" />
        <StatCard label="Submissions to review" value={m.submissions_pending ?? 0} icon={ClipboardList} />
        <StatCard label="Evaluations published" value={m.evaluations_published ?? 0} icon={UserCheck} accent="success" />
        <StatCard label="Performance badges" value={m.badges_awarded ?? 0} icon={UserCheck} accent="teal" />
      </div>

      <Card>
        <CardHeader>
          <SectionHeader title="Operations queues" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Link href="/admin/developer-verification" className="flex justify-between rounded-[8px] border border-border p-4 hover:bg-surface/50">
            <span className="text-body-sm text-navy">Developer verification</span>
            <StatusBadge status="Pending" />
          </Link>
          <Link href="/admin/company-verification" className="flex justify-between rounded-[8px] border border-border p-4 hover:bg-surface/50">
            <span className="text-body-sm text-navy">Company verification</span>
            <StatusBadge status="Pending" />
          </Link>
          <Link href="/admin/projects" className="flex justify-between rounded-[8px] border border-border p-4 hover:bg-surface/50">
            <span className="text-body-sm text-navy">Monitor project delivery</span>
            <span className="text-h4 text-navy tabular-nums">{m.submissions_pending ?? 0}</span>
          </Link>
        </CardContent>
      </Card>
    </>
  );
}