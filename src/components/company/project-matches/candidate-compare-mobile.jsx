import Link from "@/router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Check, X, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/ui/data-card";
import { RadialScore } from "@/components/ui/radial-score";
import { projectPerson } from "@/components/company/live-project";
import {
  DIMENSION_LABELS,
  dimensionRows,
  displayScore,
  parseCandidateEvidence,
  skillBreakdown,
} from "@/lib/matching-evidence";

function dimCell(value) {
  if (value == null) return <Minus className="h-4 w-4 text-muted" aria-label="Unknown" />;
  if (value >= 60) return <Check className="h-4 w-4 text-emerald-600" />;
  if (value === 0) return <X className="h-4 w-4 text-amber-600" />;
  return <Badge size="sm" className="tabular-nums">{Math.round(value)}</Badge>;
}

export function CandidateCompareMobile({ matches, projectId }) {
  const [index, setIndex] = useState(0);
  const columns = matches.map(match => {
    const evidence = parseCandidateEvidence(match);
    return {
      id: match.id,
      developerId: match.developer_id,
      name: projectPerson(match),
      rank: match.rank,
      total: displayScore(match.total_score),
      skills: skillBreakdown(match, evidence),
      evidence,
      dimensions: dimensionRows(evidence.matching),
      weekly: match.weekly_hours,
    };
  });

  if (!columns.length) {
    return <p className="text-body-sm text-muted">Run matching to compare candidates.</p>;
  }

  const col = columns[index];
  const dimensionKeys = ["technical", "practicalExperience", "assessments", "deliveryHistory", "requirementsFit"];

  return (
    <motion.div layout className="space-y-3 md:hidden" data-count-up-ignore>
      <motion.p layout className="text-caption text-muted text-center">
        Swipe between candidates — {index + 1} of {columns.length}
      </motion.p>
      <div className="flex items-center justify-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="min-h-11 min-w-11"
          disabled={index === 0}
          onClick={() => setIndex(i => i - 1)}
          aria-label="Previous candidate"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="flex gap-1.5">
          {columns.map((_, i) => (
            <button
              key={i}
              type="button"
              className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-primary" : "w-2 bg-muted/40"}`}
              onClick={() => setIndex(i)}
              aria-label={`View candidate ${i + 1}`}
            />
          ))}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="min-h-11 min-w-11"
          disabled={index === columns.length - 1}
          onClick={() => setIndex(i => i + 1)}
          aria-label="Next candidate"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={col.id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.2 }}
        >
          <DataCard>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <Badge variant="default" size="sm">#{col.rank}</Badge>
                <Link
                  href={`/company/talent/${col.developerId}${projectId ? `?projectId=${projectId}` : ""}`}
                  className="text-h4 tracking-tight mt-1 block hover:text-primary hover:underline"
                >
                  {col.name}
                </Link>
              </div>
              <RadialScore value={col.total} size="sm" label="Overall fit" />
            </div>
            <ul className="space-y-3 text-sm">
              {dimensionKeys.map(key => {
                const row = col.dimensions.find(d => d.key === key);
                return (
                  <li key={key} className="flex items-center justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-muted">{DIMENSION_LABELS[key]}</span>
                    {dimCell(row?.value)}
                  </li>
                );
              })}
              <li className="pt-1">
                <p className="text-caption text-muted mb-1">Demonstrated skills</p>
                <p className="text-body-sm">{col.skills.demonstrated.join(", ") || "—"}</p>
              </li>
              <li>
                <p className="text-caption text-muted mb-1">Gaps / unknowns</p>
                <ul className="text-body-sm text-muted space-y-1">
                  {(col.evidence.matching?.gaps || []).slice(0, 3).map((g, i) => (
                    <li key={i}>{g.unknown ? "Unknown: " : ""}{g.text}</li>
                  ))}
                  {!col.evidence.matching?.gaps?.length && "—"}
                </ul>
              </li>
            </ul>
          </DataCard>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}