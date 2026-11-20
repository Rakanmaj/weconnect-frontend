import { useState } from "react";
import Link, { useRouter } from "@/router";
import { LoadingProfile } from "@/components/account/profile-tools";
import { ProjectTabs } from "@/components/company/project-tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api, useResource } from "@/lib/api";
import { AuthError, useAuth } from "@/lib/auth";

export const isLiveProject = id => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id || "");
export const projectPerson = person => [person.first_name, person.last_name].filter(Boolean).join(" ") || "Developer";
const state = status => status.replaceAll("-", " ");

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
    <Card><CardContent className="pt-6 space-y-5">
      <p className="text-sm capitalize text-muted">{project.project_type} · {state(project.status)} · {project.delivery_mode}</p>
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
  const [salary, setSalary] = useState("");
  if (!resource.data) return <LoadingProfile error={resource.error}/>;
  const { project, matches } = resource.data;
  const permissions = user.companyAccess?.permissions || [];
  const manage = permissions.includes("projects:manage") && user.verificationStatus === "verified";
  const proposed = matches.filter(match => match.status === "proposed");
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
    <div className="mb-5 flex flex-wrap items-center gap-3">
      {manage && ["ready", "matched"].includes(project.status) && <Button disabled={busy} onClick={() => run("/match", {})}>
        {matches.length ? "Refresh matches" : "Find matches"}
      </Button>}
      {manage && proposed.length > 0 && project.status !== "closed" && <Button disabled={busy} onClick={() => run("/invites", { assignmentIds: proposed.map(match => match.id) })}>Invite all available matches</Button>}
      {project.status === "draft" && <p className="text-sm text-muted">Publish this draft before matching developers.</p>}
      {project.status !== "draft" && !matches.length && <p className="text-sm text-muted">No ranked matches have been saved yet.</p>}
    </div>
    {permissions.includes("hiring:manage") && matches.some(match => ["accepted", "selected"].includes(match.status)) && project.status !== "closed" &&
      <label className="mb-5 block max-w-xs text-sm">First salary for hire record<Input type="number" min={0} value={salary} onChange={event => setSalary(event.target.value)}/></label>}
    <div className="grid gap-4 lg:grid-cols-2">
      {matches.map(match => <Card key={match.id}><CardContent className="space-y-3 pt-6">
        <h2 className="text-h4">#{match.rank} {projectPerson(match)}</h2>
        <p className="text-sm text-muted">{match.career_path || "Career path not set"} · {match.total_score}% fit</p>
        <p className="text-sm capitalize">Invitation {state(match.status)}</p>
        {match.status === "invited" && match.expires_at && <p className="text-caption">Expires {new Date(match.expires_at).toLocaleString()}</p>}
        {match.weekly_hours && <p className="text-caption">Profile availability {match.weekly_hours} hours per week</p>}
        {match.reasons?.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">{match.reasons.map((reason, i) => <li key={i}>{reason}</li>)}</ul>}
        {manage && match.status === "proposed" && project.status !== "closed" &&
          <Button size="sm" disabled={busy} onClick={() => run("/invites", { assignmentIds: [match.id] })}>Send invitation</Button>}
        {manage && project.delivery_mode === "solo" && ["invited", "accepted"].includes(match.status) && project.status !== "closed" &&
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => {
            if (window.confirm(`End this assignment for ${projectPerson(match)}?`)) run(`/assignments/${match.id}/eliminate`, {});
          }}>End assignment</Button>}
        {permissions.includes("hiring:manage") && ["accepted", "selected"].includes(match.status) && project.status !== "closed" &&
          <Button size="sm" disabled={busy || salary === "" || Number(salary) < 0} onClick={() => run("/hires", { developerId: match.developer_id, salary: Number(salary) })}>Record hire</Button>}
      </CardContent></Card>)}
    </div>
  </>;
}
