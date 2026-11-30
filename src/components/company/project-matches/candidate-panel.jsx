import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/avatar";
import { DataCard } from "@/components/ui/data-card";
import { RadialScore } from "@/components/ui/radial-score";
import { SkillTag } from "@/components/ui/skill-tag";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { projectPerson } from "@/components/company/live-project";
import {
  dimensionRows,
  displayScore,
  evidenceKeyLabel,
  hasRubricDimensions,
  legacyBreakdownRows,
  parseCandidateEvidence,
  skillBreakdown,
} from "@/lib/matching-evidence";
import Link from "@/router";
import { BadgeCheck, Check, UserRound, X, Minus } from "lucide-react";

function EvidenceList({ items, empty, tone = "neutral" }) {
  const toneClass = {
    strength: "bg-emerald-50 border-emerald-200",
    gap: "bg-amber-50 border-amber-200",
    risk: "bg-red-50 border-red-200",
    neutral: "bg-white border-slate-200",
  }[tone];

  if (!items?.length) return <p className="text-body-sm text-slate-500 py-1">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className={`rounded-lg border px-3 py-2.5 text-body-sm text-slate-900 ${toneClass}`}>
          <p>{item.text}</p>
          {item.evidenceKeys?.length > 0 && (
            <p className="text-caption mt-1">
              Evidence: {item.evidenceKeys.map(evidenceKeyLabel).join(" · ")}
            </p>
          )}
          {item.unknown && (
            <Badge variant="default" size="sm" className="mt-2 border-slate-200 bg-slate-50 text-slate-600">
              Unknown — not scored as weakness
            </Badge>
          )}
        </li>
      ))}
    </ul>
  );
}

function DimensionBlock({ dimensions }) {
  return (
    <ul className="space-y-4 min-w-0">
      {dimensions.map(row => (
        <li key={row.key} className="min-w-0">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <span className="text-sm font-semibold text-slate-900 truncate">{row.label}</span>
            {row.value == null ? (
              <Badge variant="default" size="sm" className="border-dashed border-slate-300 bg-slate-50 text-slate-500 shrink-0">
                Unknown
              </Badge>
            ) : (
              <span className="text-sm font-bold tabular-nums text-slate-900 shrink-0">{Math.round(row.value)}</span>
            )}
          </div>
          {row.value != null ? (
            <ProgressBar value={row.value} size="sm" color="primary" className="w-full" />
          ) : (
            <div className="h-1.5 w-full rounded-full border border-dashed border-slate-300 bg-slate-50" aria-hidden />
          )}
        </li>
      ))}
    </ul>
  );
}

function CandidateActions({ manage, match, project, busy, permissions, salary, onInvite, onEliminate, onHire, className }) {
  const nodes = [];
  if (manage && match.status === "proposed" && project.status !== "closed") {
    nodes.push(
      <Button key="invite" size="sm" disabled={busy} className="min-h-11 w-full sm:w-auto" onClick={() => onInvite([match.id])}>
        Send invitation
      </Button>,
    );
  }
  if (manage && project.delivery_mode === "solo" && ["invited", "accepted"].includes(match.status)) {
    nodes.push(
      <Button key="end" size="sm" variant="secondary" disabled={busy} className="min-h-11 w-full sm:w-auto" onClick={onEliminate}>
        End assignment
      </Button>,
    );
  }
  if (permissions?.includes("hiring:manage") && ["accepted", "selected"].includes(match.status)) {
    nodes.push(
      <Button
        key="hire"
        size="sm"
        disabled={busy || salary === "" || Number(salary) < 0}
        className="min-h-11 w-full sm:w-auto"
        onClick={onHire}
      >
        Record hire
      </Button>,
    );
  }
  if (!nodes.length) return null;
  return <div className={className}>{nodes}</div>;
}

export function CandidatePanel({
  match,
  manage,
  busy,
  onInvite,
  onEliminate,
  onHire,
  project,
  permissions,
  salary,
  projectId,
}) {
  const evidence = parseCandidateEvidence(match);
  const matching = evidence.matching;
  const skills = skillBreakdown(match, evidence);
  const dimensions = dimensionRows(matching);
  const legacyBreakdown = legacyBreakdownRows(match);
  const rubricPresent = hasRubricDimensions(matching);
  const status = match.status?.replaceAll("-", " ") || "";
  const fit = displayScore(match.total_score);

  return (
    <DataCard className="overflow-hidden p-0 border-slate-200 bg-white" data-count-up-ignore>
      <div className="border-b border-slate-200 bg-slate-50/80 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-3 min-w-0 flex-1">
            <Avatar name={projectPerson(match)} size="lg" className="h-14 w-14 text-base shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary" size="sm">#{match.rank}</Badge>
                <Link
                  href={`/company/talent/${match.developer_id}?projectId=${projectId || project?.id || ""}`}
                  className="text-lg font-semibold tracking-tight text-slate-900 truncate hover:text-primary hover:underline"
                >
                  {projectPerson(match)}
                </Link>
                <Badge variant="teal" size="sm" className="capitalize">{status}</Badge>
              </div>
              <p className="text-body-sm text-slate-500 mt-1">
                {match.career_path || "Career path not set"}
                {match.weekly_hours ? ` · ${match.weekly_hours}h/week` : ""}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3 max-w-full">
                {skills.demonstrated.slice(0, 8).map(s => (
                  <SkillTag key={`d-${s}`} name={s} demonstrated />
                ))}
                {skills.claimedOnly.slice(0, 8).map(s => (
                  <SkillTag key={`c-${s}`} name={s} />
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-row items-center justify-between gap-4 sm:flex-col sm:items-end shrink-0 w-full sm:w-auto">
            <RadialScore value={fit} size="md" label="Overall fit" />
            <CandidateActions
              className="hidden sm:flex flex-col gap-2 min-w-[9rem]"
              manage={manage}
              match={match}
              project={project}
              busy={busy}
              permissions={permissions}
              salary={salary}
              onInvite={onInvite}
              onEliminate={onEliminate}
              onHire={onHire}
            />
          </div>
        </div>
      </div>

      <CandidateActions
        className="sm:hidden flex flex-col gap-2 p-4 pt-0 border-b border-slate-100"
        manage={manage}
        match={match}
        project={project}
        busy={busy}
        permissions={permissions}
        salary={salary}
        onInvite={onInvite}
        onEliminate={onEliminate}
        onHire={onHire}
      />

      <div className="p-4 sm:p-5 space-y-6 bg-white">
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-8">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1.5">
              <BadgeCheck className="h-4 w-4 text-emerald-600" />
              Demonstrated on platform
            </p>
            <p className="text-body-sm text-slate-600 leading-relaxed">
              {skills.demonstrated.length ? skills.demonstrated.join(", ") : "None recorded on platform dossiers."}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1.5">
              <UserRound className="h-4 w-4 text-slate-500" />
              Profile skills (self-reported)
            </p>
            <p className="text-body-sm text-slate-600 leading-relaxed">
              {skills.claimed.length ? skills.claimed.join(", ") : "None listed on profile."}
            </p>
          </div>
        </div>

        {rubricPresent ? (
          <SectionBlock title="Rubric dimensions">
            <DimensionBlock dimensions={dimensions} />
          </SectionBlock>
        ) : legacyBreakdown.length > 0 ? (
          <SectionBlock title="Saved score breakdown (legacy)">
            <p className="text-body-sm text-slate-500 mb-3">Earlier format — not current rubric dimensions.</p>
            <ul className="space-y-2">
              {legacyBreakdown.map(row => (
                <li key={row.key} className="flex justify-between text-body-sm gap-4">
                  <span className="text-slate-500">{row.label}</span>
                  <Badge variant="default" className="tabular-nums border-slate-200">{row.value}</Badge>
                </li>
              ))}
            </ul>
          </SectionBlock>
        ) : (
          <SectionBlock title="Rubric dimensions">
            <DimensionBlock dimensions={dimensions} />
          </SectionBlock>
        )}

        <Accordion type="single" collapsible className="w-full border-t border-slate-200 pt-2">
          <AccordionItem value="evidence" className="border-0">
            <AccordionTrigger className="text-sm font-semibold text-slate-900 py-3 hover:no-underline">
              Why this rank?
            </AccordionTrigger>
            <AccordionContent className="space-y-4">
              {match.reasons?.length > 0 && (
                <p className="text-body-sm text-slate-600 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {match.reasons.join(" ")}
                </p>
              )}
              <div>
                <p className="text-sm font-semibold mb-2 flex items-center gap-2 text-emerald-800"><Check className="h-4 w-4" /> Strengths</p>
                <EvidenceList items={matching?.strengths} empty="No grounded strengths returned." tone="strength" />
              </div>
              <div>
                <p className="text-sm font-semibold mb-2 flex items-center gap-2 text-amber-800"><Minus className="h-4 w-4" /> Gaps</p>
                <EvidenceList items={matching?.gaps} empty="No specific gaps cited." tone="gap" />
              </div>
              <div>
                <p className="text-sm font-semibold mb-2 flex items-center gap-2 text-red-800"><X className="h-4 w-4" /> Risks</p>
                <EvidenceList items={matching?.risks} empty="No risks cited." tone="risk" />
              </div>
              {matching?.unknowns?.length > 0 && (
                <div>
                  <p className="text-sm font-semibold mb-2 text-slate-900">Unknown information</p>
                  <ul className="text-body-sm text-slate-500 space-y-1.5">
                    {matching.unknowns.map((u, i) => (
                      <li key={i} className="flex gap-2">
                        <Minus className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{u.field}: {u.reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </DataCard>
  );
}

function SectionBlock({ title, children }) {
  return (
    <div className="min-w-0">
      <p className="text-sm font-semibold tracking-tight mb-3 text-slate-900">{title}</p>
      {children}
    </div>
  );
}