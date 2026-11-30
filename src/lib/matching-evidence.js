export const DIMENSION_LABELS = {
  technical: "Technical fit",
  practicalExperience: "Practical experience",
  assessments: "Assessments",
  deliveryHistory: "Delivery history",
  requirementsFit: "Requirements fit",
};

const EXECUTION_LABELS = {
  live_ai: "Live AI ranking",
  mock: "Mock provider (no live AI)",
  algorithm: "Algorithm",
  fallback: "Algorithm fallback",
  failed: "Matching failed",
  legacy: "Earlier match record",
};

export function parseCandidateEvidence(match) {
  const raw = match?.candidate_evidence;
  if (!raw) return { matching: null };
  let evidence = raw;
  if (typeof raw === "string") {
    try { evidence = JSON.parse(raw); } catch { return { matching: null }; }
  }
  return {
    ...evidence,
    matching: evidence.matching || null,
  };
}

export function executionSummary(lastMatchRun) {
  if (!lastMatchRun) return { label: "No run recorded", detail: "", aiSucceeded: false, status: "none" };
  const run = lastMatchRun;
  const status = run.executionStatus || run.execution_status || "legacy";
  const label = EXECUTION_LABELS[status] || status;
  const aiSucceeded = Boolean(run.aiSucceeded ?? run.ai_succeeded);
  let detail = "";
  if (status === "live_ai" && aiSucceeded) detail = "Scores validated against dossier evidence.";
  else if (status === "mock") detail = "Development/test provider — not live Groq.";
  else if (status === "fallback") detail = run.fallbackReason || run.fallback_reason || "AI rerank was unavailable.";
  else if (status === "failed") detail = run.errorMessage || run.error_message || "No candidates could be matched.";
  else if (status === "legacy") detail = "Saved before the new matching pipeline.";
  return { label, status, detail, aiSucceeded };
}

export function strategySummary(lastMatchRun) {
  const src = lastMatchRun || {};
  return {
    requested: src.strategyRequested || src.strategy_requested || "—",
    applied: src.strategyApplied || src.strategy_applied || "—",
    provider: src.provider || "",
    model: src.model || "",
  };
}

export function dimensionRows(matching) {
  const dims = matching?.dimensions || matching?.rubricDimensions || {};
  return Object.keys(DIMENSION_LABELS).map(key => ({
    key,
    label: DIMENSION_LABELS[key],
    value: dims[key],
    evidence: matching?.dimensionEvidence?.[key] || [],
  }));
}

export function skillBreakdown(match, evidence) {
  const claimed = [...(match.skills || [])].filter(Boolean);
  const demonstrated = [...(evidence?.practiceSkills || [])].filter(Boolean);
  const demonstratedSet = new Set(demonstrated.map(s => s.toLowerCase()));
  const claimedOnly = claimed.filter(s => !demonstratedSet.has(s.toLowerCase()));
  return { claimed, demonstrated, claimedOnly };
}

export function formatRunWhen(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

export function formatDurationMs(ms) {
  const value = ms ?? null;
  if (value == null || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  if (n < 1000) return `${Math.round(n)} ms`;
  return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)} s`;
}

/** Avoid showing misleading 0 pool counts on legacy snapshots when the field was never stored. */
export function formatPoolMetric(value, isLegacySnapshot) {
  if (value == null) return "—";
  if (isLegacySnapshot && value === 0) return "—";
  return value;
}

export function hasRubricDimensions(matching) {
  const dims = matching?.dimensions || matching?.rubricDimensions || {};
  return Object.values(dims).some(v => v != null);
}

const LEGACY_BREAKDOWN_LABELS = {
  path: "Career path fit (legacy)",
  skills: "Skills overlap (legacy)",
  practice: "Lab practice (legacy)",
  shortlist: "Shortlist breakdown",
};

/** Pre-rubric rows saved on match.breakdown — displayed as-is, not mapped to rubric. */
export function legacyBreakdownRows(match) {
  const b = match?.breakdown;
  if (!b || typeof b !== "object") return [];
  if (b.technical != null || b.requirementsFit != null) return [];
  return Object.entries(b)
    .filter(([key]) => key in LEGACY_BREAKDOWN_LABELS)
    .map(([key, value]) => ({
      key,
      label: LEGACY_BREAKDOWN_LABELS[key],
      value: typeof value === "number" ? value : null,
    }))
    .filter(row => row.value != null);
}

export function displayScore(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function evidenceKeyLabel(key) {
  if (!key) return "";
  if (key.startsWith("unknown:")) return `Unknown: ${key.slice(8)}`;
  if (key.startsWith("demonstrated.skill:")) return "Demonstrated skill (platform)";
  if (key.startsWith("claimed.skill:")) return "Profile skill (self-reported)";
  if (key.startsWith("growth.completion:")) return "Lab completion";
  if (key.startsWith("growth.assessment:")) return "Assessment result";
  if (key.startsWith("delivery.evaluation:")) return "Company project evaluation";
  if (key.startsWith("cv:")) return "CV on file";
  return key;
}

export function topRankedMatches(matches, limit = 4) {
  return [...(matches || [])]
    .filter(match => match.rank)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit);
}

export function canRematch(project) {
  return ["ready", "matched"].includes(project?.status);
}

/** When lastMatchRun is missing, surface only fields stored on match evidence — no invented timestamps. */
export function legacyRunHintsFromMatches(matches) {
  const top = topRankedMatches(matches, 1)[0];
  if (!top) return null;
  const { matching } = parseCandidateEvidence(top);
  if (!matching) return null;
  const status = matching.executionStatus || "legacy";
  return {
    poolEligible: matching.poolEligible ?? null,
    poolShortlisted: matching.poolShortlisted ?? null,
    executionStatus: status,
    aiSucceeded: Boolean(matching.aiSucceeded),
    strategyRequested: matching.strategyRequested || "",
    strategyApplied: matching.strategyApplied || "",
    provider: matching.provider || "",
    model: matching.model || "",
    fallbackReason: matching.fallbackReason || "",
    isLegacySnapshot: true,
  };
}