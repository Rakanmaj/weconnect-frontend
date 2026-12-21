import { createContext, useContext, useEffect, useMemo } from "react";
import Link, { usePathname } from "@/router";
import { useResource } from "@/lib/api";
import { cn } from "@/lib/utils";

const empty = { actions: new Map(), sections: new Map(), related: new Map(), assignments: new Map(), total: 0 };
const ActionContext = createContext(empty);
export const usePendingActions = () => useContext(ActionContext);

export function ActionProvider({ children }) {
  const { data } = useResource("/actions", { live:true });
  const index = useMemo(() => {
    const actions = new Map(), sections = new Map(), related = new Map(), assignments = new Map();
    let total = 0;
    for (const item of data?.items || []) {
      actions.set(item.key,item);
      const section = sections.get(item.section) || [];
      section.push(item);
      sections.set(item.section,section);
      if (item.relatedPath) related.set(item.relatedPath,(related.get(item.relatedPath) || 0)+1);
      if (item.assignmentId) assignments.set(item.assignmentId,(assignments.get(item.assignmentId) || 0)+1);
      if (!item.section.endsWith("/notifications")) total++;
    }
    return {actions,sections,related,assignments,total};
  },[data]);
  return <ActionContext.Provider value={index}>{children}</ActionContext.Provider>;
}

export function ActionCount({ count, label, className }) {
  if (!count) return null;
  return <span className={cn("inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-red-700 px-1 text-[11px] font-bold leading-none text-white",className)}
    title={label} aria-label={label || count+" actions needed"}>{count>99?"99+":count}</span>;
}

export function ActionMarker({ actionKey }) {
  const {actions}=usePendingActions();
  const item=actions.get(actionKey);
  useEffect(() => {
    const anchor=item?.href.split("#")[1];
    if (anchor && window.location.hash==="#"+anchor) document.getElementById(anchor)?.scrollIntoView({block:"nearest"});
  },[item?.href]);
  return <ActionCount count={item?1:0} label={item?.label}/>;
}

export function PageActions() {
  const {sections}=usePendingActions();
  const path=usePathname();
  const actions=sections.get(path);
  if (!actions?.length || path.endsWith("/notifications")) return null;
  return <details className="mb-5 rounded-lg border border-red-200 bg-red-50/60 px-4 py-3">
    <summary className="cursor-pointer text-sm font-semibold"><ActionCount count={actions.length} className="mr-2"/>Needs attention</summary>
    <ul className="mt-3 space-y-2">
      {actions.map(item=><li key={item.key} className="text-sm">
        <Link href={item.href} className="text-primary underline">{item.label}</Link>
      </li>)}
    </ul>
  </details>;
}
