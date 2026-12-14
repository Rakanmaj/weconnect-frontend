import { useState } from "react";
import Link, { useRouter } from "@/router";
import { LoadingProfile } from "@/components/account/profile-tools";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/common";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, useResource } from "@/lib/api";
import { AuthError } from "@/lib/auth";

export { isAssignmentId } from "@/lib/demo-mode";
const statusLabel = value => value.replaceAll("-", " ");

export function engagementTab(item, data) {
  if (["invited", "declined", "expired", "eliminated"].includes(item.status)) return "invitations";
  const evaluation = data.evaluations.find(entry => entry.match_id === item.id);
  if (evaluation) return evaluation.outcome;
  const phases = data.milestones.filter(phase => phase.project_id === item.project_id);
  return phases.length && phases.every(phase => data.submissions.some(sub => sub.match_id === item.id &&
    sub.milestone_id === phase.id && sub.status !== "revision")) ? "submitted" : "active";
}

/** Highest-priority engagement for dashboard highlights (active work before review-only). */
export function primaryEngagement(data) {
  if (!data?.items?.length) return null;
  const priority = item => {
    const tab = engagementTab(item, data);
    const rank = { active: 0, submitted: 1, invited: 2, completed: 3, "not-completed": 4, invitations: 5 };
    if (item.status === "invited") return rank.invited;
    return rank[tab] ?? 9;
  };
  return [...data.items].sort((a, b) => priority(a) - priority(b))[0];
}

export function engagementWorkLabel(item, data) {
  const tab = engagementTab(item, data);
  if (item.status === "invited") return "Invitation pending";
  if (tab === "active") return "In progress";
  if (tab === "submitted") return "Awaiting company review";
  if (tab === "completed") return "Completed";
  if (tab === "not-completed") return "Not completed";
  return statusLabel(item.status);
}

export function engagementProjectsHref(item, data) {
  const tab = engagementTab(item, data);
  if (item.status === "invited") return `/developer/projects/invitations/${item.id}`;
  if (["active", "submitted"].includes(tab)) return `/developer/projects/${item.id}`;
  return `/developer/projects?tab=${tab}`;
}

export function EngagementCards({ data, tab }) {
  const items = data?.items.filter(item => engagementTab(item, data) === tab) || [];
  if (!items.length) return null;
  return <div className="mb-5 grid gap-3">
    {items.map(item => <Card key={item.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
      <div className="min-w-0">
        <h2 className="text-h4 break-words">{item.title}</h2>
        <p className="text-sm text-muted">{item.company_name} · {item.project_type} · {statusLabel(item.status)}</p>
      </div>
      <Button variant="secondary" size="sm" asChild><Link href={item.status === "invited" ? `/developer/projects/invitations/${item.id}` : `/developer/projects/${item.id}`}>
        {item.status === "invited" ? "Review invitation" : "Open assignment"}
      </Link></Button>
    </CardContent></Card>)}
  </div>;
}

export function ProjectAssignment({ id }) {
  const router = useRouter();
  const resource = useResource(`/engagements/${id}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!resource.data) return <LoadingProfile error={resource.error}/>;
  const { item, brief, phases, files, evaluation } = resource.data;
  const accepted = ["accepted", "selected", "hired"].includes(item.status);
  const open = ["accepted", "selected"].includes(item.status) && item.project_status !== "closed" && !evaluation;
  const checked = phases.filter(phase => phase.checked).length;

  async function respond(decision) {
    setBusy(true);
    setError("");
    try {
      await api(`/engagements/${id}/${decision}`, { method:"POST", body:{} });
      await resource.reload();
      if (decision === "accept") router.replace(`/developer/projects/${id}`);
    } catch (err) {
      setError(err.message);
      await resource.reload().catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  return <div className="mx-auto max-w-5xl space-y-5">
    <PageHeader title={item.title} description={`${item.company_name} · ${statusLabel(item.status)}`}
      breadcrumb={<Link className="text-primary" href="/developer/projects">Back to projects</Link>}/>
    <AuthError message={error}/>
    <Card><CardContent className="space-y-4 pt-6">
      <h2 className="text-h3">Project brief</h2>
      <p className="whitespace-pre-wrap break-words">{brief?.summary}</p>
      {item.deadline && <p className="text-sm text-muted">Due {item.deadline.slice(0, 10)} (Amman time)</p>}
      {open && item.is_late && <p className="text-sm text-amber-800">The deadline has passed. You can still submit work for review.</p>}
      {item.status === "invited" && item.expires_at && <p className="text-sm text-muted">Invitation expires {new Date(item.expires_at).toLocaleString()}</p>}
      {brief?.technical_requirements && <><h3 className="font-semibold">Technical requirements</h3><p className="whitespace-pre-wrap">{brief.technical_requirements}</p></>}
      {brief?.deliverables && <><h3 className="font-semibold">Deliverables</h3><p className="whitespace-pre-wrap">{brief.deliverables}</p></>}
      {item.status === "invited" && <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => respond("accept")}>Accept invitation</Button>
        <Button variant="secondary" disabled={busy} onClick={() => respond("decline")}>Decline invitation</Button>
      </div>}
    </CardContent></Card>
    {evaluation && <Card><CardContent className="space-y-2 pt-6">
      <h2 className="text-h3">Final evaluation</h2>
      <p className="capitalize">{statusLabel(evaluation.outcome)} · {evaluation.score}%</p>
      <p className="whitespace-pre-wrap break-words text-sm">{evaluation.feedback}</p>
    </CardContent></Card>}
    <h2 className="text-h3">{accepted ? `Milestones · ${checked}/${phases.length} checked` : "Milestones"}</h2>
    {phases.map(phase => accepted
      ? <Milestone key={`${phase.id}:${phase.revision ?? 0}`} assignment={item.id} phase={phase}
          files={files.filter(file => file.milestone_id === phase.id)} open={open} paid={item.project_type === "paid"} reload={resource.reload}/>
      : <Card key={phase.id}><CardContent className="pt-6"><p className="break-words">{phase.position}. {phase.description || phase.title}</p></CardContent></Card>)}
  </div>;
}

function Milestone({ assignment, phase, files, open, paid, reload }) {
  const [draft, setDraft] = useState({
    revision: phase.revision ?? 0,
    checked: phase.checked ?? false,
    summary: phase.summary ?? "",
    demoUrl: phase.demo_url ?? "",
    repositoryUrl: phase.repository_url ?? "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const writable = open && !["submitted", "accepted"].includes(phase.submission_status);
  const endpoint = `/engagements/${assignment}/phases/${phase.id}`;
  const field = key => ({ value: draft[key], onChange: event => setDraft(value => ({ ...value, [key]: event.target.value })) });

  async function run(operation) {
    setBusy(true);
    setError("");
    try {
      await operation();
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function save(submit) {
    return run(async () => {
      const { progress } = await api(endpoint, { method:"PUT", body:draft });
      setDraft(current => ({ ...current, revision: progress.revision }));
      if (submit) await api(endpoint, { method:"POST", body:{ revision:progress.revision } });
    });
  }

  function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    return run(() => api(endpoint + "/files", { method:"POST", body }));
  }

  return <Card><CardContent className="space-y-4 pt-6">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="text-h4 break-words">{phase.position}. {phase.title}</h3>
      <span className="text-caption capitalize">{statusLabel(phase.submission_status || "draft")}</span>
    </div>
    {phase.description !== phase.title && <p className="whitespace-pre-wrap break-words text-sm">{phase.description}</p>}
    {phase.feedback && <p className="rounded-lg bg-surface p-3 text-sm whitespace-pre-wrap break-words">Reviewer feedback · {phase.feedback}</p>}
    <AuthError message={error}/>
    <fieldset disabled={!writable || busy} className="space-y-4">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={draft.checked} onChange={event => setDraft(value => ({ ...value, checked:event.target.checked }))}/> Requirement checked
      </label>
      <label className="block text-sm">Submission summary<Textarea aria-label="Submission summary" rows={3} maxLength={10000} {...field("summary")}/></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Demo URL<Input type="url" {...field("demoUrl")}/></label>
        <label className="text-sm">Private repository URL<Input type="url" {...field("repositoryUrl")}/></label>
      </div>
      {writable && <label className="block text-sm">{paid ? "Evidence or private source ZIP (PDF, PNG, JPEG, ZIP, up to 10 MB)" : "Evidence file (PDF, PNG or JPEG, up to 10 MB)"}
        <input type="file" className="mt-1 block max-w-full text-sm" accept={paid ? "application/pdf,image/png,image/jpeg,.zip" : "application/pdf,image/png,image/jpeg"} onChange={upload}/>
      </label>}
      {files.map(file => <div className="flex flex-wrap items-center gap-2 text-sm" key={file.id}>
        <a className="break-all text-primary underline" href={`/api/engagements/${assignment}/files/${file.id}`}>{file.original_name}</a>
        {writable && !file.submission_version_id && <Button variant="ghost" size="sm" onClick={() => run(() => api(endpoint + "/files/" + file.id,{ method:"DELETE", body:{} }))}>Remove</Button>}
      </div>)}
      {writable && <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => save(false)}>Save progress</Button>
        <Button disabled={draft.summary.trim().length < 5} onClick={() => save(true)}>
          {phase.submission_status === "revision" ? "Resubmit milestone" : "Submit milestone"}
        </Button>
      </div>}
    </fieldset>
  </CardContent></Card>;
}
