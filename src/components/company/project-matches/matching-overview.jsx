import { Info, RefreshCw, Users, UserCheck, Clock, Cpu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { StatCard } from "@/components/ui/stat-card";
import { DataCard, DataCardHeader } from "@/components/ui/data-card";
import {
  canRematch,
  executionSummary,
  formatDurationMs,
  formatPoolMetric,
  formatRunWhen,
  legacyRunHintsFromMatches,
  strategySummary,
} from "@/lib/matching-evidence";

export function MatchingOverview({
  project,
  lastMatchRun,
  matches,
  manage,
  busy,
  onMatch,
  matchCount,
}) {
  const legacy = !lastMatchRun ? legacyRunHintsFromMatches(matches) : null;
  const run = lastMatchRun || legacy;
  const exec = executionSummary(run);
  const strategy = strategySummary(run);
  const rematch = canRematch(project);
  const legacySnapshot = Boolean(run?.isLegacySnapshot);

  return (
    <DataCard className="mb-8" data-count-up-ignore>
      <DataCardHeader
        title="Matching overview"
        description="Rankings use verified developers, platform dossiers, and rubric dimensions. Labels reflect what actually ran."
        action={
          manage && rematch ? (
            <Button disabled={busy} onClick={onMatch} className="gap-2 min-h-11 w-full sm:w-auto">
              <RefreshCw className="h-4 w-4" />
              {matchCount ? "Rerun matching" : "Run matching"}
            </Button>
          ) : null
        }
      />

      {legacySnapshot && matchCount > 0 && (
        <Alert variant="warning" className="mb-5">
          <Info className="h-4 w-4" />
          <AlertTitle>Earlier match record</AlertTitle>
          <AlertDescription>
            No matching run audit for this project. Strategy labels come from saved match records; pool counts may be unavailable on older data.
          </AlertDescription>
        </Alert>
      )}

      {!run && matchCount === 0 && (
        <p className="text-body-sm text-muted mb-4">No matching run recorded yet for this project.</p>
      )}

      {run && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-5">
          <StatCard
            label="Eligible pool"
            value={formatPoolMetric(run.poolEligible, legacySnapshot)}
            icon={Users}
            accent="primary"
          />
          <StatCard
            label="Shortlisted"
            value={formatPoolMetric(run.poolShortlisted, legacySnapshot)}
            icon={UserCheck}
            accent="teal"
          />
          {!legacySnapshot && (
            <>
              <StatCard label="Last run" value={formatRunWhen(run.finishedAt || run.finished_at)} icon={Clock} accent="navy" />
              <StatCard label="Duration" value={formatDurationMs(run.durationMs ?? run.duration_ms)} icon={Cpu} accent="success" />
            </>
          )}
          {legacySnapshot && (
            <>
              <StatCard label="Strategy" value={strategy.applied} icon={Cpu} accent="navy" />
              <StatCard label="Requested" value={strategy.requested} icon={Cpu} accent="primary" />
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pb-1">
        <Badge variant={exec.aiSucceeded ? "teal" : "default"} className="font-medium">
          {exec.label}
        </Badge>
        {exec.aiSucceeded && <span className="text-caption text-muted">AI output validated against dossiers</span>}
        {strategy.provider && (
          <span className="text-caption text-muted">
            Provider: {strategy.provider}{strategy.model ? ` · ${strategy.model}` : ""}
          </span>
        )}
      </div>

      {(exec.detail || run?.errorMessage || run?.error_message || run?.fallbackReason || run?.fallback_reason) && (
        <Alert variant="info" className="mt-4">
          <Info className="h-4 w-4" />
          <AlertDescription>
            {run?.errorMessage || run?.error_message || exec.detail}
            {(run?.fallbackReason || run?.fallback_reason) && !(run?.errorMessage || run?.error_message)
              ? ` ${run.fallbackReason || run.fallback_reason}`
              : ""}
          </AlertDescription>
        </Alert>
      )}

      {manage && rematch && (
        <p className="text-caption text-muted mt-4 max-w-xl">
          Replaces proposed candidates only. Invited and accepted developers are kept.
        </p>
      )}

      {manage && !rematch && project?.status === "active" && (
        <Alert variant="default" className="mt-4">
          <AlertDescription>
            Matching is locked while invitations are active. Finish or close the invitation round before refreshing candidates.
          </AlertDescription>
        </Alert>
      )}
    </DataCard>
  );
}