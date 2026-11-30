import Link from "@/router";
import { Calendar, CheckCircle2, Users } from "lucide-react";
import { AuthError } from "@/lib/auth";
import { EmptyState, PageHeader } from "@/components/ui/common";
import { Card, CardContent } from "@/components/ui/card";
import { DataCard } from "@/components/ui/data-card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { LoadingProfile } from "@/components/account/profile-tools";
import { useResource } from "@/lib/api";
import { useCompanyMatchPool } from "@/lib/company-match-pool";

const stages = [
  "Recommended",
  "Interview Requested",
  "Interview Scheduled",
  "Offer",
  "Hired",
  "Rejected",
];

export default function CompanyHiringPage() {
  const hires = useResource("/company/projects/hires");
  const pool = useCompanyMatchPool();
  const pipeline = pool.pipeline;

  const hired = pipeline.filter(c => c.stage === "Hired").length;
  const inInterview = pipeline.filter(c =>
    ["Interview Requested", "Interview Scheduled"].includes(c.stage),
  ).length;

  if (pool.loading) return <LoadingProfile error={pool.error} />;

  return (
    <>
      <PageHeader title="Hiring Pipeline" description="Live stages from your project matches and recorded hires." />
      <AuthError message={pool.error || hires.error} />

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <StatCard label="Pipeline" value={pipeline.length} icon={Users} accent="primary" change="From matches" />
        <StatCard label="In interviews" value={inInterview} icon={Calendar} accent="teal" />
        <StatCard label="Hired" value={hired + (hires.data?.items?.length || 0)} icon={CheckCircle2} accent="success" />
      </div>

      {!!hires.data?.items?.length && (
        <DataCard className="mb-8">
          <h2 className="mb-3 text-sm font-semibold tracking-tight text-slate-900">Hires recorded on the platform</h2>
          <ul className="space-y-2">
            {hires.data.items.map(hire => (
              <li key={hire.id} className="rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-sm text-slate-700">
                <span className="font-medium text-slate-900">
                  {hire.first_name} {hire.last_name}
                </span>{" "}
                · {hire.title} · first salary {hire.salary} · WeConnect fee {hire.fee_amount}
              </li>
            ))}
          </ul>
        </DataCard>
      )}

      {!pipeline.length ? (
        <EmptyState
          icon={Users}
          title="No pipeline activity"
          description="When you invite and advance developers on projects, their stages appear here."
          action={
            <Button asChild size="sm">
              <Link href="/company/projects">View projects</Link>
            </Button>
          }
          className="border-slate-200 bg-white shadow-sm"
        />
      ) : (
        <>
          <div className="space-y-6 md:hidden">
            {stages.map(stage => (
              <StageColumn key={stage} stage={stage} candidates={pipeline.filter(c => c.stage === stage)} />
            ))}
          </div>
          <div className="hidden gap-4 overflow-x-auto pb-4 md:flex">
            {stages.map(stage => (
              <StageColumn
                key={stage}
                stage={stage}
                candidates={pipeline.filter(c => c.stage === stage)}
                className="w-72 flex-shrink-0"
              />
            ))}
          </div>
        </>
      )}

      <div className="mt-8 flex justify-end">
        <Button asChild className="min-h-11">
          <Link href="/company/interviews">Interviews</Link>
        </Button>
      </div>
    </>
  );
}

function StageColumn({ stage, candidates, className }) {
  return (
    <div className={className}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight text-slate-900">{stage}</h2>
        <Badge variant="default" size="sm" className="border-slate-200 bg-white text-slate-700">
          {candidates.length}
        </Badge>
      </div>
      <div className="min-h-[120px] space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
        {candidates.length === 0 ? (
          <p className="py-6 text-center text-body-sm text-slate-500">No candidates</p>
        ) : (
          candidates.map(candidate => (
            <Card key={candidate.id} className="border-slate-200 shadow-sm">
              <CardContent className="p-4">
                <div className="mb-2 flex items-center gap-2">
                  <Avatar name={candidate.developer.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{candidate.developer.name}</p>
                    <p className="truncate text-body-sm text-slate-500">{candidate.role}</p>
                  </div>
                </div>
                <p className="text-body-sm text-slate-500">{candidate.lastActivity}</p>
                <Button size="sm" variant="secondary" className="mt-3 min-h-10 w-full" asChild>
                  <Link href={`/company/talent/${candidate.developer.id}`}>View candidate</Link>
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}