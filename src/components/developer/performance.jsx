import { useState } from "react";
import { LoadingProfile } from "@/components/account/profile-tools";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api, useResource } from "@/lib/api";
import { AuthError } from "@/lib/auth";

const percent = value => value == null ? "—" : value + "%";
const date = value => new Date(value).toLocaleDateString();
const styles = "rounded-xl border border-border bg-surface p-4";

const badgeRequirements = {
  accountVerified: "Verified account",
  assessmentPassed: "Passed placement assessment for the selected path",
  internalProjects: "Five completed internal projects",
  reliability: "At least 90% reliability",
  projectPerformance: "At least 80% average project performance",
  pathSkills: "Earned evidence for the skills on the selected path",
  companyEvaluations: "Two company evaluations",
  goodStanding: "Active account in good standing",
};

function BadgeRequirements({ eligibility }) {
  if (!eligibility) return null;
  const thresholds = eligibility.thresholds;
  const labels = thresholds ? { ...badgeRequirements,
    internalProjects: 'At least ' + thresholds.internalProjects + ' completed internal projects',
    companyEvaluations: 'At least ' + thresholds.companyEvaluations + ' company evaluations',
    reliability: 'At least ' + thresholds.reliability + '% reliability',
    projectPerformance: 'At least ' + thresholds.projectPerformance + '% average project performance',
  } : badgeRequirements;
  return <div>
    <h3 className="font-semibold">WeConnect Verified requirements</h3>
    <ul className="mt-2 space-y-1 text-body-sm">
      {Object.entries(labels).map(([key, label]) => (
        <li key={key}>{eligibility.checks[key] ? "Met" : "Pending"} · {label}</li>
      ))}
    </ul>
  </div>;
}

function PerformanceMetrics({ data }) {
  const { metrics, badge } = data;
  const tiles = [
    ["Overall level", metrics.overallLevel ? `Level ${metrics.overallLevel}` : "Not assessed"],
    ["Placement level", metrics.placementLevel ? `Level ${metrics.placementLevel}` : "Not assessed"],
    ["Completion rate", percent(metrics.completionRate)],
    ["Reliability", percent(metrics.reliability)],
    ["On-time delivery", percent(metrics.onTimeRate)],
    ["Requirements accuracy", percent(metrics.requirementsAccuracy)],
    ["Average evaluation score", percent(metrics.averageScore)],
  ];
  return <>
    <p className="text-sm text-muted">{metrics.reviewed} company reviews · {metrics.completed} completed · {metrics.datedReviews} with deadline evidence</p>
    {badge && <p className="text-sm font-semibold text-teal">WeConnect Verified performance badge · awarded {date(badge.created_at)}</p>}
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {tiles.map(([label, value]) => <div className={styles} key={label}><dt className="text-caption">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}
    </dl>
    {metrics.reviewed > 0 && <p className="text-caption">Reliability averages completion and on-time delivery when deadline evidence is available.</p>}
  </>;
}

export function DeveloperPerformancePanel() {
  const { data, error } = useResource("/developer/performance");
  return <Card className="mt-6"><CardContent className="space-y-4 pt-6">
    <h2 className="text-h3">Reviewed project performance</h2>
    {!data ? <LoadingProfile error={error}/> : <>
      <PerformanceMetrics data={data}/>
      <BadgeRequirements eligibility={data.badgeEligibility}/>
      {data.evaluations.length > 0 && <ul className="space-y-3">{data.evaluations.map(entry => <li className={styles} key={entry.match_id}>
        <p className="font-semibold">{entry.title}</p>
        <p className="text-sm capitalize">{entry.outcome.replaceAll("-", " ")} · {entry.score}% · {date(entry.published_at)}</p>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted">{entry.feedback}</p>
      </li>)}</ul>}
      {data.levelHistory.length > 0 && <div className="space-y-2">
        <h3 className="font-semibold">Placement level history</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm">{data.levelHistory.map((record, index) => <li key={index}>
          {date(record.date)} · {record.title} · Level {record.level} · {record.score}%
        </li>)}</ul>
      </div>}
    </>}
  </CardContent></Card>;
}

export function AdminPerformancePanel({ id }) {
  const resource = useResource(`/admin/performance/${id}`);
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const data = resource.data;
  const options = data?.evaluations.filter(entry => entry.outcome === "completed") || [];
  const canAward = data?.badgeEligibility?.eligible && options.length > 0;

  async function changeBadge(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = data.badge ? { action:"revoke", reason } : { action:"award", evaluationId:evidence, reason };
      resource.setData(await api(`/admin/performance/${id}/badge`, { method:"POST", body }));
      setReason("");
      setEvidence("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <Card className="mt-6"><CardContent className="space-y-4 pt-6">
    <h2 className="text-h3">Verified performance badge</h2>
    {!data ? <LoadingProfile error={resource.error}/> : <>
      <PerformanceMetrics data={data}/>
      <AuthError message={error}/>
      <BadgeRequirements eligibility={data.badgeEligibility}/>
      {(data.badge || canAward) && <form onSubmit={changeBadge} className="max-w-xl space-y-3">
        {!data.badge && <label className="block text-sm">Completed company evaluation
          <select aria-label="Completed company evaluation" required className="mt-1 block w-full rounded-lg border border-border bg-white p-2" value={evidence} onChange={event => setEvidence(event.target.value)}>
            <option value="">Select evidence</option>
            {options.map(entry => <option key={entry.match_id} value={entry.match_id}>{entry.title} · {entry.score}% · {date(entry.published_at)}</option>)}
          </select>
        </label>}
        <label className="block text-sm">Reason for {data.badge ? "revocation" : "award"}
          <Textarea aria-label={data.badge ? "Reason for revocation" : "Reason for award"} rows={3} required minLength={3} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)}/>
        </label>
        <Button type="submit" disabled={busy || reason.trim().length < 3 || (!data.badge && !evidence)}>
          {data.badge ? "Revoke performance badge" : "Award performance badge"}
        </Button>
      </form>}
      {data.badgeHistory.length > 0 && <div className="space-y-2">
        <h3 className="font-semibold">Badge history</h3>
        <ul className="space-y-1 text-sm">{data.badgeHistory.map((entry, index) => <li key={index}>
          {date(entry.created_at)} · {entry.action === "award" ? "Awarded" : "Revoked"} · {entry.reason}
        </li>)}</ul>
      </div>}
    </>}
  </CardContent></Card>;
}
