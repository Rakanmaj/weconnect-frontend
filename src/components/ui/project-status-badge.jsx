import { Badge } from "@/components/ui/badge";

const STYLES = {
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  ready: "bg-sky-50 text-sky-800 border-sky-200",
  matched: "bg-violet-50 text-violet-800 border-violet-200",
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  closed: "bg-slate-100 text-slate-600 border-slate-200",
};

export function ProjectStatusBadge({ status, className }) {
  const key = (status || "draft").toLowerCase();
  const label = key.replaceAll("-", " ");
  return (
    <Badge variant="default" size="sm" className={`capitalize border ${STYLES[key] || STYLES.draft} ${className || ""}`}>
      {label}
    </Badge>
  );
}