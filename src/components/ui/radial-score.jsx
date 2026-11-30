import { cn } from "@/lib/utils";

/** Radial fit gauge — value 0–100. Label renders below the ring for readability. */
export function RadialScore({ value, size = "md", className, label = "Overall fit" }) {
  const score = value == null || Number.isNaN(Number(value)) ? null : Math.min(100, Math.max(0, Math.round(Number(value))));
  const dims = { sm: 72, md: 96, lg: 112 }[size];
  const stroke = { sm: 6, md: 7, lg: 8 }[size];
  const r = (dims - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = score == null ? c : c - (score / 100) * c;

  return (
    <div className={cn("inline-flex flex-col items-center gap-1.5", className)} data-count-up-ignore>
      <div className="relative" style={{ width: dims, height: dims }}>
        <svg width={dims} height={dims} className="-rotate-90" aria-hidden>
          <circle cx={dims / 2} cy={dims / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-slate-200" />
          <circle
            cx={dims / 2}
            cy={dims / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className={cn(
              score == null
                ? "text-slate-300"
                : score >= 70
                  ? "text-emerald-500"
                  : score >= 40
                    ? "text-blue-600"
                    : "text-amber-500",
            )}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn("font-bold tabular-nums text-slate-900", size === "sm" ? "text-lg" : "text-xl")}>
            {score ?? "—"}
          </span>
        </div>
      </div>
      {label ? (
        <span className="text-xs font-medium text-slate-500 text-center leading-tight">{label}</span>
      ) : null}
    </div>
  );
}