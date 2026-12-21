import { useState } from "react";
import Link, { useRouter } from "@/router";
import { UserPlus } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MatchingOverview } from "@/components/company/project-matches/matching-overview";
import { CandidatePanel } from "@/components/company/project-matches/candidate-panel";
import { CandidateCompare } from "@/components/company/project-matches/candidate-compare";
import { topRankedMatches } from "@/lib/matching-evidence";
import { LoadingProfile } from "@/components/account/profile-tools";
import { ProjectTabs } from "@/components/company/project-tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { api, useResource } from "@/lib/api";
import { AuthError, useAuth } from "@/lib/auth";
import { canUseCompanyPath } from "@/lib/company-access";
import { formatCurrency, isPaidProjectType } from "@/lib/platform-config";

export { isLiveProject } from "@/lib/demo-mode";
export const projectPerson = person => [person.first_name, person.last_name].filter(Boolean).join(" ") || "Developer";
const state = status => status.replaceAll("-", " ");

function matchEvidence(match) {
  const raw = match.candidate_evidence;
  if (!raw) return null;
  try {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
}

export function LiveProjectOverview({ id }) {
  const { user } = useAuth();
  const router = useRouter();
  const { data, error } = useResource(`/company/projects/${id}`);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return <LoadingProfile error={error}/>;
  const { project, brief, milestones } = data;
  const draft = project.status === "draft";
  const canManage = user.companyAccess?.permissions.includes("projects:manage");

  async function removeDraft() {
    setBusy(true);
    setActionError("");
    try {
      await api(`/company/projects/${id}`, { method: "DELETE", body: {} });
      router.replace("/company/projects");
    } catch (err) {
      setActionError(err.message);
      setBusy(false);
    }
  }

  return <>
    <ProjectTabs live projectId={id} projectTitle={project.title}/>
    <AuthError message={actionError}/>
    <Card className="border-slate-200 bg-white"><CardContent className="pt-6 space-y-5">
      <p className="text-sm capitalize text-slate-500">{project.project_type} · {state(project.status)} · {project.delivery_mode}</p>
      {brief?.summary && <p className="whitespace-pre-wrap break-words">{brief.summary}</p>}
      {brief && <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Developer role</dt><dd>{brief.career_path || "Flexible"}</dd></div>
        <div><dt className="font-semibold">Skills</dt><dd>{brief.skills.join(", ") || "—"}</dd></div>
        <div><dt className="font-semibold">Deadline</dt><dd>{project.deadline?.slice(0, 10) || "Unscheduled"}</dd></div>
        <div><dt className="font-semibold">Weekly workload</dt><dd>{project.weekly_hours ? project.weekly_hours + " hours" : "Flexible"}</dd></div>
      </dl>}
      {milestones.length > 0 && <div><h2 className="text-h4">Milestones</h2><ol className="list-decimal pl-5">{milestones.map(item =>
        <li key={item.id} className="whitespace-pre-wrap break-words">{item.description || item.title}</li>
      )}</ol></div>}
      {brief?.technical_requirements && <div><h2 className="text-h4">Technical requirements</h2><p className="whitespace-pre-wrap break-words">{brief.technical_requirements}</p></div>}
      {brief?.deliverables && <div><h2 className="text-h4">Deliverables</h2><p className="whitespace-pre-wrap break-words">{brief.deliverables}</p></div>}
      {draft && canManage && <div className="flex flex-wrap gap-2">
        <Button asChild><Link href={`/company/projects/new?draft=${id}`}>Edit draft</Link></Button>
        <Button variant="secondary" disabled={busy} onClick={() => window.confirm("Delete this project draft?") && removeDraft()}>Delete draft</Button>
      </div>}
    </CardContent></Card>
  </>;
}

export function ProjectMatches({ id }) {
  const { user } = useAuth();
  const resource = useResource(`/company/projects/${id}`);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("candidates");
  if (!resource.data) return <LoadingProfile error={resource.error}/>;
  const { project, matches, lastMatchRun } = resource.data;
  const permissions = user.companyAccess?.permissions || [];
  const manage = permissions.includes("projects:manage") && user.verificationStatus === "verified";
  const proposed = matches.filter(match => match.status === "proposed");
  const topCandidates = topRankedMatches(matches, 4);
  const otherMatches = matches.filter(match => !topCandidates.some(row => row.id === match.id));
  const endpoint = `/company/projects/${id}`;
  async function run(action, body) {
    setBusy(true);
    setError("");
    try {
      const updated = await api(endpoint + action, { method:"POST", body });
      resource.setData(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <ProjectTabs live projectId={id} projectTitle={project.title}/>
    <AuthError message={error}/>
    {project.status === "draft" && <p className="text-body-sm text-muted mb-6">Publish this draft before matching developers.</p>}

    <MatchingOverview
      project={project}
      lastMatchRun={lastMatchRun}
      matches={matches}
      manage={manage}
      busy={busy}
      onMatch={() => run("/match", {})}
      matchCount={matches.length}
    />

    {manage && proposed.length > 0 && project.status !== "closed" && (
      <div className="mb-6 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => run("/invites", { assignmentIds: proposed.map(match => match.id) })}>
          <UserPlus className="h-4 w-4" />
          Invite all proposed ({proposed.length})
        </Button>
      </div>
    )}


    {!matches.length && project.status !== "draft" && (
      <p className="text-body-sm text-muted mb-6">No ranked matches yet. Run matching when the project is published.</p>
    )}

    {matches.length > 0 && (
      <Tabs value={view} onValueChange={setView} className="mb-8">
        <TabsList>
          <TabsTrigger value="candidates">Top candidates</TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
        </TabsList>
        <TabsContent value="candidates" className="space-y-4">
          {topCandidates.map(match => (
            <CandidatePanel
              key={match.id}
              match={match}
              project={project}
              projectId={project.id}
              manage={manage}
              busy={busy}
              permissions={permissions}

              onInvite={ids => run("/invites", { assignmentIds: ids })}
              onEliminate={() => {
                if (window.confirm(`End this assignment for ${projectPerson(match)}?`)) run(`/assignments/${match.id}/eliminate`, {});
              }}

            />
          ))}
          {topCandidates.length < 4 && (
            <p className="text-caption text-muted">Fewer than four developers were eligible for this brief.</p>
          )}
          {otherMatches.length > 0 && (
            <div className="pt-4 border-t border-border">
              <p className="text-label mb-3">Other match records</p>
              <ul className="space-y-2 text-body-sm text-muted">
                {otherMatches.map(match => (
                  <li key={match.id}>#{match.rank} {projectPerson(match)} — {state(match.status)}</li>
                ))}
              </ul>
            </div>
          )}
        </TabsContent>
        <TabsContent value="compare" className="mt-4">
          <p className="text-body-sm text-muted mb-4 max-w-2xl hidden md:block">
            Side-by-side rubric comparison. Checkmarks and scores reflect stored data — unknowns are not treated as zero.
          </p>
          <CandidateCompare matches={topCandidates} projectId={project.id} />
        </TabsContent>
      </Tabs>
    )}
  </>;
}

export function LiveProjectAnalysis({ id }) {
  const { data, error } = useResource(`/company/projects/${id}`);
  if (!data) return <LoadingProfile error={error}/>;
  const { project, brief, milestones, matches } = data;
  const ranked = matches.filter((match) => match.rank);
  const topScore = ranked.length ? Math.max(...ranked.map((match) => Number(match.total_score) || 0)) : null;
  const estHours =
    project.duration_weeks && project.weekly_hours ? project.duration_weeks * project.weekly_hours : null;
  const reasons = [...new Set(ranked.flatMap((match) => match.reasons || []))].slice(0, 6);
  return (
    <>
      <ProjectTabs live projectId={id} projectTitle={project.title}/>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Delivery mode", value: project.delivery_mode || "solo" },
          { label: "Est. hours", value: estHours ?? "—" },
          { label: "Top match score", value: topScore != null ? `${topScore}%` : "—" },
          { label: "Published status", value: project.status },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="pt-6">
              <p className="text-caption">{item.label}</p>
              <p className="mt-1 text-h3 capitalize text-foreground">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><h2 className="text-h3 text-foreground">Matching insights</h2></CardHeader>
          <CardContent>
            {reasons.length ? (
              <ul className="space-y-3">
                {reasons.map((rec) => (
                  <li key={rec} className="flex gap-3 text-body-sm">
                    <Badge variant="teal" size="sm">Match</Badge>
                    <span className="text-muted">{rec}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body-sm text-muted">Run matching on the Matches tab to populate ranked developers and reasons.</p>
            )}
            <p className="mt-4 text-caption text-muted">
              Narrative AI recommendations from the demo flow are not stored by the API. Insights here come from match ranking reasons returned by the backend.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><h2 className="text-h3 text-foreground">Milestone breakdown</h2></CardHeader>
          <CardContent className="space-y-4">
            {!milestones.length && <p className="text-body-sm text-muted">No milestones saved on this project brief.</p>}
            {milestones.map((item) => (
              <div key={item.id}>
                <div className="mb-1 flex justify-between gap-2 text-body-sm">
                  <span className="truncate pr-2 text-foreground">{item.title || item.description}</span>
                  <span className="shrink-0 text-muted">Phase {item.position}</span>
                </div>
                <ProgressBar value={item.position} max={Math.max(milestones.length, 1)} color="teal" size="sm"/>
              </div>
            ))}
            {brief?.skills?.length > 0 && (
              <p className="text-caption text-muted">Required skills: {brief.skills.join(", ")}</p>
            )}
          </CardContent>
        </Card>
      </div>
      <div className="mt-6 flex justify-end">
        <Button asChild><Link href={`/company/projects/${id}/matches`}>Review matches</Link></Button>
      </div>
    </>
  );
}

export function LiveProjectDecision({ id }) {
  const { user } = useAuth();
  const resource = useResource("/company/projects/" + id);
  const delivery = useResource("/company/projects/" + id + "/delivery");
  if (!resource.data) return <LoadingProfile error={resource.error}/>;
  const { project, matches, hires } = resource.data;
  const completed = (delivery.data?.evaluations || []).filter(item => item.outcome === "completed");
  return <>
    <ProjectTabs live projectId={id} projectTitle={project.title}/>
    <div className="grid gap-4 md:grid-cols-2">
      <Card><CardContent className="space-y-3 pt-6">
        <h2 className="text-h3">Hiring decision</h2>
        {hires.length > 0 && <p className="text-sm">{hires.length} recorded hire{hires.length === 1 ? "" : "s"}.</p>}
        <Button asChild variant="secondary"><Link href="/company/hiring">Open hiring pipeline</Link></Button>
      </CardContent></Card>
      {isPaidProjectType(project.project_type) && canUseCompanyPath(user,"/company/payments") &&
        <Card><CardContent className="space-y-3 pt-6">
          <h2 className="text-h3">Purchase or hire</h2>
          {!completed.length && <p className="text-sm text-muted">Publish a completed evaluation to make the assignment available for invoicing.</p>}
          <ul className="list-inside list-disc text-sm">{completed.map(item => {
            const candidate = matches.find(match => match.id === item.match_id);
            return <li key={item.match_id} className="mb-2">
              {candidate ? projectPerson(candidate) : "Developer"} · {item.score}%{" "}
              <Link className="text-primary underline" href={`/company/payments?assignment=${item.match_id}`}>Choose invoice or hire</Link>
            </li>;
          })}</ul>
          <Button asChild variant="secondary"><Link href="/company/payments">Open manual finance</Link></Button>
        </CardContent></Card>}
    </div>
  </>;
}
