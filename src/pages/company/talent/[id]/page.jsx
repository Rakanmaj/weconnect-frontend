import Link from "@/router";
import { notFound, useSearchParams } from "@/router";
import { Suspense, useMemo } from "react";
import { isUuid } from "@/lib/demo-mode";
import { ArrowLeft } from "lucide-react";
import { MatchScore } from "@/components/ui/progress";
import { StatusBadge } from "@/components/ui/status-badges";
import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/ui/data-card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { LoadingProfile } from "@/components/account/profile-tools";
import { CompanyDeveloperProfile } from "@/components/company/company-developer-profile";
import { useCompanyMatchPool } from "@/lib/company-match-pool";
import { displayScore, parseCandidateEvidence } from "@/lib/matching-evidence";

function TalentDetailContent({ id }) {
  if (!isUuid(id)) notFound();

  const searchParams = useSearchParams();
  const projectId = searchParams.get("projectId");
  const pool = useCompanyMatchPool();

  const developer = useMemo(() => pool.developers.find(d => d.id === id), [pool.developers, id]);
  const focusMatch = useMemo(() => {
    const forDev = pool.matches.filter(m => (m.developer_id || m.developerId) === id);
    if (projectId) {
      return forDev.find(m => (m.projectId || m.project_id) === projectId)
        || pool.matches.find(
          m => (m.developer_id || m.developerId) === id && (m.projectId || m.project_id) === projectId,
        );
    }
    return forDev[0] || developer?.matches?.[0];
  }, [developer, pool.matches, projectId, id]);

  const evidence = focusMatch ? parseCandidateEvidence(focusMatch) : null;
  const matching = evidence?.matching;

  const matchContext = (
    <>
      {focusMatch && (
        <DataCard padding="compact" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-caption text-slate-500">Project match</p>
            <p className="text-sm font-medium text-slate-900">{focusMatch.projectTitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {focusMatch && <MatchScore score={displayScore(focusMatch) ?? focusMatch.total_score} size="sm" />}
            <StatusBadge status={(focusMatch.status || "").replaceAll("-", " ")} className="capitalize" />
          </div>
        </DataCard>
      )}

      {matching?.strengths?.length > 0 && (
        <DataCard>
          <h2 className="mb-3 text-sm font-semibold tracking-tight text-slate-900">Why they matched</h2>
          <ul className="space-y-2">
            {matching.strengths.slice(0, 5).map((item, i) => (
              <li key={i} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-slate-800">
                {item.text || item}
              </li>
            ))}
          </ul>
        </DataCard>
      )}

      {developer?.matches?.length > 1 && (
        <DataCard>
          <h2 className="mb-3 text-sm font-semibold tracking-tight text-slate-900">Your projects</h2>
          <Accordion type="single" collapsible className="w-full">
            {developer.matches.map(match => (
              <AccordionItem key={match.id} value={match.id} className="border-slate-200">
                <AccordionTrigger className="text-sm font-medium text-slate-900">
                  {match.projectTitle} · {Math.round(displayScore(match) ?? match.total_score ?? 0)}% fit
                </AccordionTrigger>
                <AccordionContent>
                  <Button size="sm" variant="secondary" asChild>
                    <Link href={`/company/projects/${match.projectId || match.project_id}/matches`}>Open matches</Link>
                  </Button>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </DataCard>
      )}
    </>
  );

  return (
    <>
      <Link
        href={projectId ? `/company/projects/${projectId}/matches` : "/company/talent"}
        className="mb-4 inline-flex items-center gap-1 text-body-sm text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        {projectId ? "Back to matches" : "Back to talent"}
      </Link>

      <CompanyDeveloperProfile
        developerId={id}
        matchContext={matchContext}
        headerExtra={
          projectId ? (
            <Button size="sm" className="min-h-10 w-full sm:w-auto" asChild>
              <Link href={`/company/projects/${projectId}/matches`}>Project matches</Link>
            </Button>
          ) : null
        }
      />
    </>
  );
}

export default function TalentDetailPage({ params }) {
  return (
    <Suspense fallback={<LoadingProfile />}>
      <TalentDetailContent id={params.id} />
    </Suspense>
  );
}