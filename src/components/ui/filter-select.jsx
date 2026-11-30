import { cn } from "@/lib/utils";

export function FilterSelect({ value, onChange, children, className, "aria-label": ariaLabel }) {
  return (
    <select
      value={value}
      onChange={onChange}
      aria-label={ariaLabel}
      className={cn(
        "h-11 min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm",
        "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-0",
        className,
      )}
    >
      {children}
    </select>
  );
}