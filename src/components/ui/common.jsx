import { cn } from "@/lib/utils";
export function EmptyState({ icon: Icon, title, description, action, className }) {
    return (<div className={cn("flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/50 py-12 px-6 text-center", className)}>
      {Icon && (<div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
          <Icon className="h-7 w-7 text-slate-500" strokeWidth={1.75}/>
        </div>)}
      <h3 className="text-h4 tracking-tight text-foreground">{title}</h3>
      {description && (<p className="text-body-sm text-muted mt-2 max-w-md">{description}</p>)}
      {action && <div className="mt-6 min-h-[44px] flex items-center">{action}</div>}
    </div>);
}
export function Skeleton({ className }) {
    return (<div className={cn("animate-pulse rounded-[6px] bg-gray-100", className)} aria-hidden/>);
}
export function PageHeader({ title, description, action, breadcrumb, className, }) {
    return (<div className={cn("mb-8 min-w-0", className)}>
      {breadcrumb && <div className="mb-2">{breadcrumb}</div>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="text-h1 tracking-tight text-foreground truncate">{title}</h1>
          {description && (<p className="text-body-sm text-muted mt-1 max-w-2xl">{description}</p>)}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>);
}
export function SectionHeader({ title, description, action, className, }) {
    return (<div className={cn("flex items-start justify-between gap-4 mb-4 min-w-0", className)}>
      <div className="min-w-0">
        <h2 className="text-h3 text-navy">{title}</h2>
        {description && <p className="text-body-sm text-muted mt-0.5">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>);
}
export function FormField({ label, required, helper, error, children, className, }) {
    return (<div className={cn("space-y-2 mb-5", className)}>
      <label className="text-label text-navy block">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {(helper || error) && (<p className={cn("text-caption", error ? "text-red-600" : "")}>
          {error || helper}
        </p>)}
    </div>);
}
