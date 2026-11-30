import { cn } from "@/lib/utils";
import { TrendingDown, TrendingUp } from "lucide-react";

const accentStyles = {
  primary: "bg-blue-50 text-blue-600 border-blue-100",
  teal: "bg-teal-50 text-teal-700 border-teal-100",
  navy: "bg-slate-100 text-slate-800 border-slate-200",
  success: "bg-emerald-50 text-emerald-700 border-emerald-100",
  warning: "bg-amber-50 text-amber-700 border-amber-100",
};

export function StatCard({
  label,
  value,
  change,
  trend,
  icon: Icon,
  accent = "primary",
  className,
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm",
        className,
      )}
      data-count-up-ignore
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-xl font-bold tracking-tight text-slate-900 tabular-nums">{value ?? "—"}</p>
        {change ? (
          <p
            className={cn(
              "flex items-center gap-1 text-xs font-medium pt-0.5",
              trend === "up" && "text-emerald-600",
              trend === "down" && "text-red-600",
              !trend && "text-slate-500",
            )}
          >
            {trend === "up" && <TrendingUp className="h-3.5 w-3.5" />}
            {trend === "down" && <TrendingDown className="h-3.5 w-3.5" />}
            {change}
          </p>
        ) : null}
      </div>
      {Icon ? (
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border", accentStyles[accent])}>
          <Icon className="h-4 w-4" strokeWidth={2} />
        </div>
      ) : null}
    </div>
  );
}