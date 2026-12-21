import { useState } from "react";
import Link, { useRouter } from "@/router";
import { LoadingProfile } from "@/components/account/profile-tools";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/common";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ActionCount, ActionMarker, usePendingActions } from "@/components/layout/action-indicators";
import { GitHubConnection } from "@/components/github-connection";
import { ProjectCodeReview } from "@/components/project-code-review";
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
  const { assignments } = usePendingActions();
  const items = data?.items.filter(item => engagementTab(item, data) === tab) || [];
  if (!items.length) return null;
  return <div className="mb-5 grid gap-3">
    {items.map(item => <Card key={item.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-h4 break-words">{item.title}<ActionCount count={assignments.get(item.id)}/></h2>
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
  const resource = useResource(`/engagements/${id}`,{live:true});
  const github = useResource("/github/status",{live:true});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!resource.data) return <LoadingProfile error={resource.error}/>;
  const { item, brief, phases, files, evaluation, codeReview } = resource.data;
  const accepted = ["accepted", "selected", "hired"].includes(item.status);
  const open = ["accepted", "selected"].includes(item.status) && item.project_status !== "closed" && !evaluation;
  const checked = phases.filter(phase => phase.checked).length;

  async function respond(decision, body = {}) {
    setBusy(true);
    setError("");
    try {
      await api(`/engagements/${id}/${decision}`, { method:"POST", body });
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
      <h2 className="flex items-center gap-2 text-h3">Project brief<ActionMarker actionKey={"invitation:"+item.id}/></h2>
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
    {codeReview && <ProjectCodeReview meeting={codeReview} actionKey={"code-review:"+item.id}>
      {["requested", "confirmed"].includes(codeReview.status) && <div className="flex flex-wrap gap-2">
        {codeReview.status === "requested" && <Button disabled={busy} onClick={() => respond("code-review", { action:"confirm", revision:codeReview.revision })}>Confirm meeting</Button>}
        <Button variant="secondary" disabled={busy} onClick={() => respond("code-review", { action:"reschedule", revision:codeReview.revision })}>Request a new time</Button>
      </div>}
    </ProjectCodeReview>}
    {evaluation && <Card><CardContent className="space-y-2 pt-6">
      <h2 className="text-h3">Final evaluation</h2>
      <p className="capitalize">{statusLabel(evaluation.outcome)} · {evaluation.score}%</p>
      <p className="whitespace-pre-wrap break-words text-sm">{evaluation.feedback}</p>
    </CardContent></Card>}
    <h2 className="text-h3">{accepted ? `Milestones · ${checked}/${phases.length} checked` : "Milestones"}</h2>
    {open && phases.some(phase=>!["accepted","submitted"].includes(phase.submission_status)) && <Card><CardContent className="space-y-2 pt-6">
      <h3 className="text-h4">GitHub publishing</h3>
      <GitHubConnection status={github.data} assignmentId={item.id}/>
    </CardContent></Card>}
    {phases.map(phase => accepted
      ? <Milestone key={`${phase.id}:${phase.revision ?? 0}`} assignment={item.id} phase={phase}
          files={files.filter(file => file.milestone_id === phase.id)} open={open} paid={item.project_type === "paid"} githubConnected={Boolean(github.data?.login)} reload={resource.reload}/>
      : <Card key={phase.id}><CardContent className="pt-6"><p className="break-words">{phase.position}. {phase.description || phase.title}</p></CardContent></Card>)}
  </div>;
}

const filePickerClass = [
  "mt-2 block w-full max-w-md rounded-md text-sm text-muted",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
  "file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-border file:bg-white",
  "file:px-4 file:py-2 file:font-medium file:text-navy file:transition-colors",
  "hover:file:border-primary hover:file:bg-primary/5 disabled:opacity-50 disabled:file:cursor-not-allowed",
].join(" ");

function Milestone({ assignment, phase, files, open, paid, githubConnected, reload }) {
  const [zip,setZip]=useState(null);
  const [inviteResult,setInviteResult]=useState("");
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

  function publish() {
    if (!zip) return;
    const body=new FormData();
    body.append("file",zip);
    body.append("payload",JSON.stringify({revision:draft.revision,checked:draft.checked,summary:draft.summary,demoUrl:draft.demoUrl}));
    return run(() => api(endpoint+"/publish",{method:"POST",body}));
  }

  async function sendGitHubInvite() {
    const repository=paid ? "a separate private repository containing the submitted ZIP" : "the private project repository, including its history and future uploads";
    if (!window.confirm(`Invite the company’s GitHub representative to ${repository}? They can edit the repository and keep a copy of the code.`)) return;
    setBusy(true);
    setError("");
    setInviteResult("");
    try {
      const {status,login}=await api(endpoint+"/github-invite",{method:"POST",body:{}});
      const message={
        sent:`GitHub invitation sent to @${login}.`,
        pending:`The GitHub invitation to @${login} is pending.`,
        "has-access":`@${login} already has GitHub access.`,
      };
      setInviteResult(message[status]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    return run(() => api(endpoint + "/files", { method:"POST", body }));
  }

  return <Card id={"milestone-"+phase.id} className="scroll-mt-20"><CardContent className="space-y-4 pt-6">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="flex items-center gap-2 text-h4 break-words">{phase.position}. {phase.title}<ActionMarker actionKey={"milestone:"+assignment+":"+phase.id}/></h3>
      <span className="text-caption capitalize">{statusLabel(phase.submission_status || "draft")}</span>
    </div>
    {phase.description !== phase.title && <p className="whitespace-pre-wrap break-words text-sm">{phase.description}</p>}
    {phase.feedback && <p className="rounded-lg bg-surface p-3 text-sm whitespace-pre-wrap break-words">Reviewer feedback · {phase.feedback}</p>}
    {!writable && /^https:\/\/github\.com\//i.test(phase.repository_url || "") && <a className="inline-block text-sm text-primary underline"
      href={phase.repository_url} target="_blank" rel="noreferrer">Open submitted GitHub commit</a>}
    <AuthError message={error}/>
    {phase.githubShare && <div className="space-y-2">
      <Button type="button" size="sm" variant="secondary" disabled={Boolean(phase.githubShare.reason) || busy}
        onClick={sendGitHubInvite}>Send GitHub invite to company</Button>
      {phase.githubShare.reason && <p className="text-sm text-muted">{phase.githubShare.reason}</p>}
      {inviteResult && <p role="status" className="text-sm">{inviteResult}</p>}
    </div>}
    <fieldset disabled={!writable || busy} className="space-y-4">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={draft.checked} onChange={event => setDraft(value => ({ ...value, checked:event.target.checked }))}/> Requirement checked
      </label>
      <label className="block text-sm">Submission summary<Textarea aria-label="Submission summary" rows={3} maxLength={10000} {...field("summary")}/></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Demo URL<Input type="url" {...field("demoUrl")}/></label>
        <label className="text-sm">GitHub link for manual submission
          <Input type="url" placeholder="https://github.com/owner/repo" maxLength={2048} {...field("repositoryUrl")}/>
        </label>
      </div>
      {writable && paid && <p className="text-sm text-muted">After submitting, you can send a private GitHub review invite. ZIP downloads in WeConnect unlock after purchase confirmation.</p>}
      {writable && <label className="block text-sm">{paid ? "Evidence or private source ZIP (PDF, PNG, JPEG, ZIP, up to 10 MB)" : "Evidence file (PDF, PNG or JPEG, up to 10 MB)"}
        <input type="file" className={filePickerClass} accept={paid ? "application/pdf,image/png,image/jpeg,.zip" : "application/pdf,image/png,image/jpeg"} onChange={upload}/>
      </label>}
      {files.map(file => <div className="flex flex-wrap items-center gap-2 text-sm" key={file.id}>
        <a className="break-all text-primary underline" href={`/api/engagements/${assignment}/files/${file.id}`}>{file.original_name}</a>
        {writable && !file.submission_version_id && <Button variant="ghost" size="sm" onClick={() => run(() => api(endpoint + "/files/" + file.id,{ method:"DELETE", body:{} }))}>Remove</Button>}
      </div>)}
      {writable && githubConnected && <div className="space-y-2 rounded-lg border border-border p-3">
        <label className="block text-sm">Source ZIP for GitHub (up to 10 MB)
          <input className={filePickerClass} type="file" accept=".zip,application/zip" onChange={event=>setZip(event.target.files?.[0] || null)}/>
        </label>
        <p className="text-sm text-muted">Upload the full project each time. WeConnect merges it into <code>main</code> before submitting. Leaving files out of this ZIP can remove them from the project.</p>
        <Button type="button" disabled={!zip||draft.summary.trim().length<5} loading={busy} onClick={publish}>Push to GitHub &amp; submit</Button>
      </div>}
      {writable && <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => save(false)}>Save progress</Button>
        <Button disabled={draft.summary.trim().length < 5 || !draft.repositoryUrl.trim()} onClick={() => save(true)}>
          {phase.submission_status === "revision" ? "Resubmit milestone" : "Submit milestone"}
        </Button>
      </div>}
    </fieldset>
  </CardContent></Card>;
}
