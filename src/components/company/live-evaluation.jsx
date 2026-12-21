import { useState } from "react";
import Link, { useRouter, useSearchParams } from "@/router";
import { ExternalLink, Play, Users } from "lucide-react";
import { LoadingProfile } from "@/components/account/profile-tools";
import { ProjectTabs } from "@/components/company/project-tabs";
import { projectPerson } from "@/components/company/live-project";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ActionMarker } from "@/components/layout/action-indicators";
import { ProjectCodeReview } from "@/components/project-code-review";
import { Textarea } from "@/components/ui/textarea";
import { ProgressBar } from "@/components/ui/progress";
import { StatusBadge } from "@/components/ui/status-badges";
import { api, useResource } from "@/lib/api";
import { AuthError } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const outcomeLabel = value => value === "completed" ? "Completed" : "Not completed";
const percent = value => value == null ? "—" : value + "%";
const assignmentSubmissions = (data, id) => data.submissions.filter(row => row.match_id === id);
const acceptedStatuses = new Set(["accepted", "selected", "hired"]);

function milestoneProgress(milestones, submissions, progress, matchId) {
  if (!milestones?.length) return { percent: 0, lastUpdate: null, label: "Not started" };
  const submissionRows = submissions.filter((row) => row.match_id === matchId);
  const progressRows = progress?.filter((row) => row.match_id === matchId) || [];
  const checked = progressRows.filter((row) => row.checked).length;
  const submitted = milestones.filter((phase) => {
    const row = submissionRows.find((entry) => entry.milestone_id === phase.id);
    return row && ["submitted", "accepted"].includes(row.status);
  }).length;
  const done = Math.max(checked, submitted);
  const timestamps = [
    ...submissionRows.map((row) => row.updated_at || row.submitted_at),
    ...progressRows.map((row) => row.updated_at),
  ].filter(Boolean);
  const lastUpdate = timestamps.length ? timestamps.sort().at(-1) : null;
  const percentValue = Math.round((done / milestones.length) * 100);
  const label =
  submitted === milestones.length ? "All milestones submitted" : submitted > 0 ? "In progress" : checked > 0 ? "Drafting" : "Not started";
  return { percent: percentValue, lastUpdate, label };
}

export function LiveProjectProgress({ id }) {
  const overview = useResource(`/company/projects/${id}`);
  const delivery = useResource(`/company/projects/${id}/delivery`,{live:true});
  if (!overview.data) return <LoadingProfile error={overview.error}/>;
  const { project, milestones, matches, submissions } = overview.data;
  const progress = delivery.data?.progress;
  const accepted = matches.filter((match) => acceptedStatuses.has(match.status));
  return (
    <>
      <ProjectTabs live projectId={id} projectTitle={project.title}/>
      <AuthError message={delivery.error}/>
      <div className="mb-6 flex items-start gap-3 rounded-[8px] border border-amber-200 bg-amber-50 p-4">
        <Users className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"/>
        <div>
          <p className="text-label text-amber-900">Independent contributors — not a team</p>
          <p className="mt-0.5 text-body-sm text-amber-800">
            Only developers who accepted appear here. Progress uses milestone drafts and submissions from the API.
          </p>
        </div>
      </div>
      {!accepted.length ? (
        <Card><CardContent className="pt-6 text-body-sm text-muted">No accepted developers yet. Send invitations from Matches.</CardContent></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {accepted.map((match) => {
            const stats = milestoneProgress(milestones, submissions, progress, match.id);
            return (
              <Card key={match.id}>
                <CardContent className="pt-6">
                  <div className="mb-4 flex items-center gap-3">
                    <Avatar name={projectPerson(match)}/>
                    <div>
                      <p className="text-label text-foreground">{projectPerson(match)}</p>
                      <p className="text-caption">{match.career_path || "Developer"} · Solo contributor</p>
                      <StatusBadge status={stats.label} className="mt-1"/>
                    </div>
                  </div>
                  <ProgressBar value={stats.percent} showLabel color="teal"/>
                  <p className="mt-2 text-caption">
                    Updated {stats.lastUpdate ? formatDate(stats.lastUpdate) : "—"}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      <div className="mt-6 flex justify-end">
        <Button asChild><Link href={`/company/projects/${id}/submissions`}>Review submissions</Link></Button>
      </div>
    </>
  );
}

export function LiveProjectSubmissions({ id }) {
  const { data, error } = useResource(`/company/projects/${id}/delivery`,{live:true});
  if (!data) return <LoadingProfile error={error}/>;
  const developers = data.assignments.filter((person) => assignmentSubmissions(data, person.id).length > 0);
  const latestVersion = (submission) =>
    data.versions?.filter((row) => row.submission_id === submission.id).sort((a, b) => b.version - a.version)[0]
    || submission;
  return (
    <>
      <ProjectTabs live projectId={id} projectTitle={data.project.title}/>
      <p className="mb-4 text-body-sm text-muted">
        Review each developer&apos;s milestone evidence. Files and links come from submitted versions.
      </p>
      {!developers.length ? (
        <Card><CardContent className="pt-6 text-body-sm text-muted">No submissions yet. Developers who declined or are still in progress are not listed here.</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {developers.map((person) => {
            const rows = assignmentSubmissions(data, person.id);
            const lastSubmitted = rows.map((row) => row.updated_at || row.submitted_at).filter(Boolean).sort().at(-1);
            const overall = rows.every((row) => row.status === "accepted")
              ? "Accepted"
              : rows.some((row) => row.status === "revision")
                ? "Revision requested"
                : "Submitted";
            return (
              <Card key={person.id}>
                <CardContent className="pt-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={projectPerson(person)}/>
                      <div className="min-w-0">
                        <p className="text-label text-foreground">{projectPerson(person)}</p>
                        <p className="text-caption">{lastSubmitted ? `Last activity ${formatDate(lastSubmitted)}` : "Submitted"}</p>
                        <StatusBadge status={overall} className="mt-2"/>
                      </div>
                    </div>
                    <p className="text-caption">{rows.length} milestone submission{rows.length === 1 ? "" : "s"}</p>
                  </div>
                  <div className="mt-4 space-y-4">
                    {data.milestones.map((phase) => {
                      const row = rows.find((entry) => entry.milestone_id === phase.id);
                      if (!row) return null;
                      const version = latestVersion(row);
                      const history = (data.versions || [])
                        .filter(entry => entry.submission_id === row.id)
                        .sort((a, b) => b.version - a.version);
                      return (
                        <div key={phase.id} className="space-y-2 border-t border-border pt-3">
                          <p className="text-label">{phase.title}</p>
                          <p className="text-body-sm text-muted whitespace-pre-wrap break-words">{version.summary || row.summary}</p>
                          <SubmissionLinks row={version} projectId={id} files={data.files || []}/>
                          {history.length > 1 && (
                            <SubmissionVersionHistory versions={history} files={data.files || []} projectId={id} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4">
                    <Button variant="secondary" size="sm" asChild>
                      <Link href={`/company/projects/${id}/evaluation?assignment=${person.id}`}>Open evaluation</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      <div className="mt-6">
        <Button asChild><Link href={`/company/projects/${id}/compare`}>Compare submissions</Link></Button>
      </div>
    </>
  );
}

function SubmissionVersionHistory({ versions, files, projectId }) {
  return (
    <Accordion type="single" collapsible className="mt-2 rounded-lg border border-border px-3">
      <AccordionItem value="history">
        <AccordionTrigger className="text-caption py-2">Version history ({versions.length})</AccordionTrigger>
        <AccordionContent className="space-y-3 pb-3">
          {versions.map(entry => (
            <div key={entry.id} className="rounded-md bg-surface p-3 text-body-sm">
              <p className="text-label">Version {entry.version}</p>
              {entry.submitted_at && <p className="text-caption">{formatDate(entry.submitted_at)}</p>}
              <p className="mt-1 whitespace-pre-wrap break-words text-muted">{entry.summary || "—"}</p>
              <SubmissionLinks row={entry} projectId={projectId} files={files} />
            </div>
          ))}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function SubmissionLinks({ row, projectId, files }) {
  const versionId = row.version_id || row.id;
  const linked = files.filter(file => file.submission_version_id === versionId);
  return <div className="flex flex-wrap items-center gap-2">
    {row.demo_url && /^https?:\/\//i.test(row.demo_url) && <Button asChild variant="secondary" size="sm">
      <a href={row.demo_url} target="_blank" rel="noreferrer"><Play className="h-4 w-4"/> View demo</a>
    </Button>}
    {row.repository_url && /^https:\/\/github\.com\//i.test(row.repository_url) ? <Button asChild variant="secondary" size="sm">
      <a href={row.repository_url} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4"/> Open GitHub</a>
    </Button> : row.has_repository && !row.repository_url && <span className="text-sm text-muted">GitHub link submitted · Available after purchase confirmation</span>}
    {linked.map(file => {
      const preview = file.mime_type?.startsWith("image/") || file.mime_type === "application/pdf";
      const href = `/api/company/projects/${projectId}/evidence/${file.id}${preview ? "?view=inline" : ""}`;
      return <Button asChild key={file.id} variant="secondary" size="sm">
        <a href={href} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4"/> {file.original_name}</a>
      </Button>;
    })}
  </div>;
}

export function LiveProjectCompare({ id }) {
  const { data, error } = useResource(`/company/projects/${id}/delivery`,{live:true});
  if (!data) return <LoadingProfile error={error}/>;
  const submitted = data.assignments.filter(person => assignmentSubmissions(data, person.id).length > 0);
  return <>
    <ProjectTabs live projectId={id} projectTitle={data.project.title}/>
    {!submitted.length ? <Card><CardContent className="pt-6">No submitted milestones to compare.</CardContent></Card> :
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead><tr className="border-b bg-surface">
            <th scope="col" className="p-4">Delivery evidence</th>
            {submitted.map(person => <th scope="col" key={person.id} className="min-w-32 p-4">{projectPerson(person)}</th>)}
          </tr></thead>
          <tbody>
            {data.milestones.map(phase => <tr key={phase.id} className="border-b">
              <th scope="row" className="p-4 font-medium">{phase.title}</th>
              {submitted.map(person => {
                const entry = data.submissions.find(row => row.match_id === person.id && row.milestone_id === phase.id);
                return <td key={person.id} className="p-4 capitalize">{entry?.status || "Awaiting submission"}</td>;
              })}
            </tr>)}
            <tr className="border-b">
              <th scope="row" className="p-4">Requirements accuracy</th>
              {submitted.map(person => <td key={person.id} className="p-4">{percent(data.evaluations.find(row => row.match_id === person.id)?.requirements_accuracy)}</td>)}
            </tr>
            <tr>
              <th scope="row" className="p-4">Final evaluation</th>
              {submitted.map(person => {
                const review = data.evaluations.find(row => row.match_id === person.id);
                return <td key={person.id} className="p-4">{review ? `${outcomeLabel(review.outcome)} · ${review.score}%` : "Pending review"}</td>;
              })}
            </tr>
          </tbody>
        </table>
      </Card>}
    <div className="mt-5 flex justify-end"><Button asChild><Link href={`/company/projects/${id}/evaluation`}>Open evaluation</Link></Button></div>
  </>;
}

export function LiveProjectEvaluation({ id }) {
  const delivery = useResource(`/company/projects/${id}/delivery`,{live:true});
  const rubric = useResource(`/company/projects/${id}/rubric`);
  const selectedId = useSearchParams().get("assignment");
  const router = useRouter();
  if (!delivery.data || !rubric.data) return <LoadingProfile error={delivery.error || rubric.error}/>;
  const data = delivery.data;
  const selected = data.assignments.find(person => person.id === selectedId) || data.assignments[0];
  return <>
    <ProjectTabs live projectId={id} projectTitle={data.project.title}/>
    {!selected ? <Card><CardContent className="pt-6">No accepted developers to evaluate.</CardContent></Card> : <>
      <label className="mb-5 block max-w-xs text-sm font-semibold">Developer assignment
        <select aria-label="Developer assignment" className="mt-2 h-11 w-full rounded-lg border border-border bg-white px-3" value={selected.id} onChange={event => router.replace(`/company/projects/${id}/evaluation?assignment=${event.target.value}`)}>
          {data.assignments.map(person => <option key={person.id} value={person.id}>{projectPerson(person)}</option>)}
        </select>
      </label>
      <AssignmentEvaluation key={selected.id} projectId={id} person={selected} milestones={data.milestones}
        submissions={assignmentSubmissions(data, selected.id)} files={data.files || []} rubric={rubric.data.rubric}
        evaluation={data.evaluations.find(row => row.match_id === selected.id)} reload={delivery.reload}
        codeReviewEnabled={data.codeReviewsEnabled} meeting={data.codeReviews?.find(row => row.match_id === selected.id)}/>
    </>}
  </>;
}

function AssignmentEvaluation({ projectId, person, milestones, submissions, files, rubric, evaluation, reload, codeReviewEnabled, meeting }) {
  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState("");
  const [outcome, setOutcome] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const complete = milestones.length > 0 && milestones.every(phase => submissions.some(row => row.milestone_id === phase.id && row.status !== "revision"));
  const endpoint = `/company/projects/${projectId}/assignments/${person.id}`;
  const submissionIds = submissions.map(row => row.version_id || row.id);
  const reviewComplete = meeting?.status === "completed" && meeting.submission_ids.length === submissionIds.length
    && submissionIds.every(submissionId => meeting.submission_ids.includes(submissionId));
  const resultScores = evaluation?.scores || scores;
  const allScores = rubric.criteria.every(item => scores[item.key]);

  async function send(action, body) {
    setBusy(true);
    setError("");
    try {
      await api(endpoint + action, { method:"POST", body });
      await reload();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function publish(event) {
    event.preventDefault();
    return send("/evaluation", {
      rubricVersion:rubric.version, scores, feedback, outcome,
      submissionIds,
    });
  }

  return <div className="space-y-5">
    <AuthError message={error}/>
    <Card><CardContent className="space-y-4 pt-6">
      <h2 className="text-h3">Submissions from {projectPerson(person)}</h2>
      {milestones.map(phase => {
        const row = submissions.find(entry => entry.milestone_id === phase.id);
        return <div key={phase.id} id={"milestone-"+phase.id} className="space-y-2 border-b border-border pb-3 scroll-mt-20">
          <h3 className="flex items-center gap-2 font-semibold break-words">{phase.title}<ActionMarker actionKey={"milestone:"+person.id+":"+phase.id}/></h3>
          {row ? <>
            <p className="text-caption capitalize">{row.status}{row.version ? ` · Version ${row.version}` : ""}</p>
            <p className="whitespace-pre-wrap break-words text-sm">{row.summary}</p>
            <SubmissionLinks row={row} projectId={projectId} files={files}/>
            {row.feedback && <p className="text-sm text-muted">Milestone feedback · {row.feedback}</p>}
            {!evaluation && row.status === "submitted" &&
              <MilestoneReview key={row.version_id || row.id} disabled={busy} onReview={(note, accept) => send("/feedback", {
                milestoneId:phase.id, feedback:note, accept, version:row.version || undefined,
              })}/>}
          </> : <p className="text-sm text-muted">Awaiting submission</p>}
        </div>;
      })}
    </CardContent></Card>
    {codeReviewEnabled && (!evaluation || meeting) && <CompanyCodeReview assignmentId={person.id} meeting={meeting} complete={complete} disabled={busy || !!evaluation}
      onAction={body => send("/code-review", body)}/>}
    <Card id="final-evaluation" className="scroll-mt-20"><CardContent className="space-y-4 pt-6">
      <h2 className="flex items-center gap-2 text-h3">Final evaluation<ActionMarker actionKey={"evaluation:"+person.id}/></h2>
      {evaluation && <p className="font-semibold">{outcomeLabel(evaluation.outcome)} · {evaluation.score}%</p>}
      {!evaluation && !complete && <p className="text-sm text-muted">Every milestone needs a current submission before you can publish an evaluation.</p>}
      {!evaluation && complete && codeReviewEnabled && !reviewComplete && <p className="text-sm text-muted">Complete the code-review meeting before publishing.</p>}
      <form onSubmit={publish}>
        <fieldset disabled={busy || !complete || (codeReviewEnabled && !reviewComplete) || !!evaluation} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {rubric.criteria.map(criterion => <label key={criterion.key} className="text-sm">
              {criterion.label} ({criterion.weight}%)
              <select aria-label={criterion.label} required value={resultScores[criterion.key] || ""} onChange={event => setScores(current => ({ ...current, [criterion.key]:Number(event.target.value) }))}
                className="mt-1 h-10 w-full rounded-lg border border-border bg-white px-3">
                <option value="">Choose a score</option>
                {[1,2,3,4,5].map(value => <option key={value} value={value}>{value} / 5</option>)}
              </select>
            </label>)}
          </div>
          <label className="block text-sm">Feedback for this developer<Textarea aria-label="Feedback for this developer" rows={4} required minLength={3} maxLength={5000}
            value={evaluation?.feedback || feedback} onChange={event => setFeedback(event.target.value)}/></label>
          {!evaluation && <>
            <label className="block text-sm">Completion outcome
              <select aria-label="Completion outcome" required className="mt-1 block h-10 rounded-lg border border-border bg-white px-3" value={outcome} onChange={event => setOutcome(event.target.value)}>
                <option value="">Choose an outcome</option><option value="completed">Completed</option><option value="not-completed">Not completed</option>
              </select>
            </label>
            <Button type="submit" disabled={!outcome || !allScores || feedback.trim().length < 3}>Publish evaluation</Button>
          </>}
        </fieldset>
      </form>
    </CardContent></Card>
  </div>;
}

function CompanyCodeReview({ assignmentId, meeting, complete, disabled, onAction }) {
  const [editing, setEditing] = useState(false);
  const revision = meeting?.revision ?? 0;
  const schedule = !meeting || ["reschedule-requested", "superseded"].includes(meeting.status) || editing;

  async function request(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const beginsAt = new Date(fields.get("beginsAt")).toISOString();
    if (await onAction({ action:"request", revision, beginsAt, meetingUrl:fields.get("meetingUrl") })) setEditing(false);
  }

  return <ProjectCodeReview meeting={meeting} actionKey={"code-review:"+assignmentId}>
    {!complete && <p className="text-sm text-muted">The meeting can be requested after all milestones have current submissions.</p>}
    {complete && schedule && <form onSubmit={request} className="space-y-3">
      <fieldset disabled={disabled} className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Meeting date and time (local)<Input name="beginsAt" type="datetime-local" required/></label>
        <label className="text-sm">Meeting link<Input name="meetingUrl" type="url" placeholder="https://" maxLength={2048} required/></label>
      </fieldset>
      <Button disabled={disabled} type="submit">Request code-review meeting</Button>
    </form>}
    {complete && !schedule && ["requested", "confirmed"].includes(meeting?.status) && <div className="flex flex-wrap gap-2">
      <Button variant="secondary" disabled={disabled} onClick={() => setEditing(true)}>Propose a new time</Button>
      {meeting.status === "confirmed" && <Button disabled={disabled} onClick={() => onAction({ action:"complete", revision })}>Mark review complete</Button>}
    </div>}
  </ProjectCodeReview>;
}

function MilestoneReview({ onReview, disabled }) {
  const [note, setNote] = useState("");
  return <div className="space-y-2">
    <label className="block text-sm">Milestone feedback<Textarea aria-label="Milestone feedback" rows={2} value={note} maxLength={5000} onChange={event => setNote(event.target.value)}/></label>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" disabled={disabled || note.trim().length < 2} onClick={() => onReview(note, false)}>Request revision</Button>
      <Button size="sm" variant="secondary" disabled={disabled || note.trim().length < 2} onClick={() => onReview(note, true)}>Accept milestone</Button>
    </div>
  </div>;
}
