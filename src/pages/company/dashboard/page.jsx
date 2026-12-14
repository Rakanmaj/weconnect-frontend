import Link from "@/router";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertCircle, BarChart3, Briefcase, CreditCard, LineChart, Plus, Sparkles, Users } from "lucide-react";
import { PageHeader, SectionHeader, EmptyState } from "@/components/ui/common";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProjectStatusBadge } from "@/components/ui/project-status-badge";
import { Avatar } from "@/components/ui/avatar";
import { MatchScore } from "@/components/ui/progress";
import { AuthError, useAuth } from "@/lib/auth";
import { useResource } from "@/lib/api";
import { CompanyMemberDashboard } from "@/components/company/member-dashboard";
import { useCompanyMatchPool } from "@/lib/company-match-pool";
import { LoadingProfile } from "@/components/account/profile-tools";

const pendingActions = [];
const FUNNEL_STAGES = ["Recommended", "Interview Requested", "Interview Scheduled", "Offer", "Hired"];

export default function CompanyDashboardPage() {
  const { user } = useAuth();
  const projects = useResource("/company/projects");
  const hires = useResource("/company/projects/hires");
  const pool = useCompanyMatchPool();
  const hiring = useResource("/company/hiring");

  const activeProjects = useMemo(
    () =>
      (projects.data?.items ?? []).filter(p =>
        ["active", "matched", "ready"].includes(String(p.status).toLowerCase()),
      ),
    [projects.data],
  );

  const working = useMemo(
    () => pool.matches.filter(m => ["accepted", "selected", "hired"].includes((m.status || "").toLowerCase())),
    [pool.matches],
  );

  const funnel = useMemo(() => {
    if (!hiring.data) return [];
    const {candidates,interviews,offers} = hiring.data;
    const totals = Object.fromEntries(FUNNEL_STAGES.map(stage => [stage,0]));
    for (const row of candidates) {
      if (row.status === "rejected") continue;
      if (row.status === "hired") totals.Hired++;
      else if (offers.some(offer => offer.candidate_id === row.id && ["sent","accepted"].includes(offer.status))) totals.Offer++;
      else if (interviews.some(interview => interview.candidate_id === row.id && ["confirmed","completed"].includes(interview.status))) totals["Interview Scheduled"]++;
      else if (interviews.some(interview => interview.candidate_id === row.id && ["requested","reschedule-requested"].includes(interview.status))) totals["Interview Requested"]++;
      else totals.Recommended++;
    }
    return FUNNEL_STAGES.map(stage => ({stage,count:totals[stage]})).filter(row => row.count > 0);
  }, [hiring.data]);

  const totalFees = (hires.data?.items ?? []).reduce((s, h) => s + (Number(h.fee_amount) || 0), 0);

  if (["Evaluator", "Recruiter"].includes(user.companyAccess?.role)) return <CompanyMemberDashboard />;
  if (pool.loading || !projects.data) return <LoadingProfile error={pool.error || projects.error} />;

  const topMatches = pool.developers.slice(0, 4);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Overview of projects, hiring, and payments."
        action={
          <Link href="/company/projects/new">
            <Button className="min-h-11">
              <Plus className="h-4 w-4" />
              New project
            </Button>
          </Link>
        }
      />
      <AuthError message={projects.error || hires.error || hiring.error} />

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active projects" value={activeProjects.length} icon={Briefcase} accent="primary" change={`${projects.data?.items?.length ?? 0} total`} />
        <StatCard label="Developers working" value={working.length} icon={Users} accent="teal" change="Accepted on projects" />
        <StatCard label="Pipeline candidates" value={hiring.data?.candidates.length ?? 0} icon={Sparkles} accent="navy" change="From the hiring pipeline" />
        <StatCard
          label="Recorded hire fees"
          value={`$${totalFees.toLocaleString()}`}
          icon={CreditCard}
          accent="success"
          change={hires.data?.items?.length ? `${hires.data.items.length} hires` : "No hires yet"}
        />
      </div>

      <div className="mb-8 grid gap-6 lg:grid-cols-3">
        <Card className="border-slate-200 bg-white lg:col-span-2">
          <CardHeader>
            <SectionHeader title="Active projects" />
          </CardHeader>
          <CardContent className="space-y-3">
            {!activeProjects.length && (
              <EmptyState
                icon={Briefcase}
                title="No active projects"
                description="Create a project to start matching verified developers."
                action={
                  <Button asChild size="sm">
                    <Link href="/company/projects/new">Create project</Link>
                  </Button>
                }
                className="border-0 bg-transparent py-10"
              />
            )}
            {activeProjects.map(project => (
              <Link
                key={project.id}
                href={`/company/projects/${project.id}`}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-4 transition-colors hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{project.title}</p>
                  <p className="text-body-sm capitalize text-slate-500">{project.project_type?.replaceAll("-", " ")}</p>
                </div>
                <ProjectStatusBadge status={project.status} />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <SectionHeader title="Pending actions" />
          </CardHeader>
          <CardContent className="space-y-3">
            <EmptyState
              icon={AlertCircle}
              title="You're all caught up"
              description="No decisions are waiting on you right now."
              className="border-0 bg-transparent py-8"
            />
            {pendingActions.map(item => (
              <Link key={item.id} href={item.href} className="flex gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div className="min-w-0">
                  <p className="text-body-sm font-medium text-slate-900">{item.action}</p>
                  <p className="text-caption truncate">{item.project}</p>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <SectionHeader
              title="AI top matches"
              description="Best-fit developers across your projects"
              action={
                <Link href="/company/talent">
                  <Button variant="ghost" size="sm">
                    Talent explorer
                  </Button>
                </Link>
              }
            />
          </CardHeader>
          <CardContent className="space-y-3">
            {!topMatches.length && (
              <EmptyState
                icon={Sparkles}
                title="No matches yet"
                description="Matches appear after you publish a project and run matching."
                action={
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/company/projects">Go to projects</Link>
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            )}
            {topMatches.map(dev => (
              <Link
                key={dev.id}
                href={`/company/talent/${dev.id}`}
                className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
              >
                <Avatar name={dev.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{dev.name}</p>
                  <p className="text-caption truncate">{dev.role}</p>
                </div>
                {dev.matchScore != null && <MatchScore score={dev.matchScore} size="sm" />}
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <SectionHeader title="Hiring funnel" />
          </CardHeader>
          <CardContent>
            {funnel.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No funnel data yet"
                description="Shortlist candidates and schedule interviews to see the active hiring stages."
                action={
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/company/hiring">Open hiring</Link>
                  </Button>
                }
                className="py-6"
              />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={funnel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="stage" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <SectionHeader
            title="Payments summary"
            action={
              <Link href="/company/payments">
                <Button variant="secondary" size="sm">
                  View all
                </Button>
              </Link>
            }
          />
        </CardHeader>
        <CardContent>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-caption text-slate-500">Total fees recorded</p>
              <p className="text-xl font-bold tracking-tight text-slate-900">${totalFees.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-caption text-slate-500">Hire records</p>
              <p className="text-xl font-bold tracking-tight text-slate-900">{hires.data?.items?.length ?? 0}</p>
            </div>
            <div>
              <p className="text-caption text-slate-500">Outstanding</p>
              <p className="text-xl font-bold tracking-tight text-slate-900">$0</p>
            </div>
          </div>
          <EmptyState
            icon={LineChart}
            title="No payment history chart yet"
            description="Hire fee totals update as you record hires on paid projects."
            action={
              <Button asChild variant="secondary" size="sm">
                <Link href="/company/payments">View payments</Link>
              </Button>
            }
            className="py-8"
          />
        </CardContent>
      </Card>
    </>
  );
}