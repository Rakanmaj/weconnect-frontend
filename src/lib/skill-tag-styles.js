/** Deterministic tint for skill tech tags (display only). */
const SKILL_TINTS = [
  "bg-sky-50 text-sky-800 border-sky-200",
  "bg-emerald-50 text-emerald-800 border-emerald-200",
  "bg-violet-50 text-violet-800 border-violet-200",
  "bg-amber-50 text-amber-900 border-amber-200",
  "bg-rose-50 text-rose-800 border-rose-200",
  "bg-cyan-50 text-cyan-900 border-cyan-200",
];

export function skillTagClass(name) {
  const n = (name || "").toLowerCase();
  let hash = 0;
  for (let i = 0; i < n.length; i++) hash = (hash + n.charCodeAt(i) * (i + 1)) % SKILL_TINTS.length;
  if (n.includes("react") || n.includes("node")) return "bg-sky-50 text-sky-800 border-sky-200";
  if (n.includes("python")) return "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (n.includes("java")) return "bg-amber-50 text-amber-900 border-amber-200";
  return SKILL_TINTS[hash];
}