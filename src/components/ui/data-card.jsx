import { cn } from "@/lib/utils";

export function DataCard({ className, children, padding = "default", ...props }) {
  const pad = { default: "p-5 sm:p-6", compact: "p-4", none: "" }[padding];
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 bg-white shadow-sm",
        pad,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function DataCardHeader({ className, title, description, action }) {
  return (
    <div className={cn("mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="min-w-0">
        {title && <h3 className="text-h4 tracking-tight text-foreground">{title}</h3>}
        {description && <p className="text-body-sm text-muted mt-0.5">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}