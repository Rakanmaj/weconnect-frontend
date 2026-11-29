import { useState } from "react";
import Link from "@/router";
import { LoadingProfile } from "@/components/account/profile-tools";
import { ProjectTabs } from "@/components/company/project-tabs";
import { projectPerson } from "@/components/company/live-project";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api, useResource } from "@/lib/api";
import { AuthError } from "@/lib/auth";

const outcomeLabel = value => value === "completed" ? "Completed" : "Not completed";
const percent = value => value == null ? "—" : value + "%";
const assignmentSubmissions = (data, id) => data.submissions.filter(row => row.match_id === id);

export function LiveProjectCompare({ id }) {
  const { data, error } = useResource(`/company/projects/${id}/delivery`);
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
  const delivery = useResource(`/company/projects/${id}/delivery`);
  const rubric = useResource(`/company/projects/${id}/rubric`);
  const [selectedId, setSelectedId] = useState("");
  if (!delivery.data || !rubric.data) return <LoadingProfile error={delivery.error || rubric.error}/>;
  const data = delivery.data;
  const selected = data.assignments.find(person => person.id === selectedId) || data.assignments[0];
  return <>
    <ProjectTabs live projectId={id} projectTitle={data.project.title}/>
    {!selected ? <Card><CardContent className="pt-6">No accepted developers to evaluate.</CardContent></Card> : <>
      <label className="mb-5 block max-w-xs text-sm font-semibold">Developer assignment
        <select aria-label="Developer assignment" className="mt-2 h-11 w-full rounded-lg border border-border bg-white px-3" value={selected.id} onChange={event => setSelectedId(event.target.value)}>
          {data.assignments.map(person => <option key={person.id} value={person.id}>{projectPerson(person)}</option>)}
        </select>
      </label>
      <AssignmentEvaluation key={selected.id} projectId={id} person={selected} milestones={data.milestones}
        submissions={assignmentSubmissions(data, selected.id)} files={data.files || []} rubric={rubric.data.rubric}
        evaluation={data.evaluations.find(row => row.match_id === selected.id)} reload={delivery.reload}/>
    </>}
  </>;
}

function AssignmentEvaluation({ projectId, person, milestones, submissions, files, rubric, evaluation, reload }) {
  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState("");
  const [outcome, setOutcome] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const complete = milestones.length > 0 && milestones.every(phase => submissions.some(row => row.milestone_id === phase.id && row.status !== "revision"));
  const endpoint = `/company/projects/${projectId}/assignments/${person.id}`;
  const resultScores = evaluation?.scores || scores;
  const allScores = rubric.criteria.every(item => scores[item.key]);

  async function send(action, body) {
    setBusy(true);
    setError("");
    try {
      await api(endpoint + action, { method:"POST", body });
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function publish(event) {
    event.preventDefault();
    return send("/evaluation", {
      rubricVersion:rubric.version, scores, feedback, outcome,
      submissionIds:submissions.map(row => row.version_id || row.id),
    });
  }

  return <div className="space-y-5">
    <AuthError message={error}/>
    <Card><CardContent className="space-y-4 pt-6">
      <h2 className="text-h3">Submissions from {projectPerson(person)}</h2>
      {milestones.map(phase => {
        const row = submissions.find(entry => entry.milestone_id === phase.id);
        return <div key={phase.id} className="space-y-2 border-b border-border pb-3">
          <h3 className="font-semibold break-words">{phase.title}</h3>
          {row ? <>
            <p className="text-caption capitalize">{row.status}{row.version ? ` · Version ${row.version}` : ""}</p>
            <p className="whitespace-pre-wrap break-words text-sm">{row.summary}</p>
            {row.demo_url && /^https?:\/\//i.test(row.demo_url) && <a className="text-sm text-primary underline" href={row.demo_url} target="_blank" rel="noreferrer">Open demo</a>}
            {files.filter(file => file.submission_version_id === row.version_id).map(file =>
              <a key={file.id} className="block break-all text-sm text-primary underline" href={`/api/company/projects/${projectId}/evidence/${file.id}`}>{file.original_name}</a>
            )}
            {row.feedback && <p className="text-sm text-muted">Milestone feedback · {row.feedback}</p>}
            {!evaluation && row.status === "submitted" &&
              <MilestoneReview key={row.version_id || row.id} disabled={busy} onReview={(note, accept) => send("/feedback", {
                milestoneId:phase.id, feedback:note, accept, version:row.version || undefined,
              })}/>}
          </> : <p className="text-sm text-muted">Awaiting submission</p>}
        </div>;
      })}
    </CardContent></Card>
    <Card><CardContent className="space-y-4 pt-6">
      <h2 className="text-h3">Final evaluation</h2>
      {evaluation && <p className="font-semibold">{outcomeLabel(evaluation.outcome)} · {evaluation.score}%</p>}
      {!evaluation && !complete && <p className="text-sm text-muted">Every milestone needs a current submission before you can publish an evaluation.</p>}
      <form onSubmit={publish}>
        <fieldset disabled={busy || !complete || !!evaluation} className="space-y-4">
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
