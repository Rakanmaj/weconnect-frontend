import Link from "@/router";
import { flexRender } from "@tanstack/react-table/flex-render";
import { getCoreRowModel, useLegacyTable } from "@tanstack/react-table/legacy";
import { Check, X, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataCard } from "@/components/ui/data-card";
import { projectPerson } from "@/components/company/live-project";
import { CandidateCompareMobile } from "@/components/company/project-matches/candidate-compare-mobile";
import {
  DIMENSION_LABELS,
  dimensionRows,
  displayScore,
  parseCandidateEvidence,
  skillBreakdown,
} from "@/lib/matching-evidence";

function ScoreCell({ value }) {
  if (value == null || value === "") {
    return <Minus className="h-4 w-4 text-muted mx-auto" aria-label="Unknown" />;
  }
  const n = displayScore(value);
  if (n == null) return <span className="text-body-sm text-center block">{value}</span>;
  if (n >= 65) return <Check className="h-4 w-4 text-emerald-600 mx-auto" aria-label={`Strong: ${n}`} />;
  if (n < 35) return <X className="h-4 w-4 text-amber-600 mx-auto" aria-label={`Weak: ${n}`} />;
  return <Badge variant="default" size="sm" className="tabular-nums font-semibold mx-auto">{n}</Badge>;
}

const DIMENSION_KEYS = ["technical", "practicalExperience", "assessments", "deliveryHistory", "requirementsFit"];

export function CandidateCompare({ matches, projectId }) {
  if (!matches.length) {
    return <p className="text-body-sm text-muted">Run matching to compare candidates.</p>;
  }

  const columnsData = matches.map(match => {
    const evidence = parseCandidateEvidence(match);
    const skills = skillBreakdown(match, evidence);
    return {
      id: match.id,
      developerId: match.developer_id,
      name: projectPerson(match),
      rank: match.rank,
      total: match.total_score,
      skills,
      evidence,
      dimensions: dimensionRows(evidence.matching),
      weekly: match.weekly_hours,
      placement: evidence.placementScore,
      completions: evidence.completions,
    };
  });

  const metricRows = [
    { id: "overall", label: "Overall fit", text: false, getValue: col => col.total },
    ...DIMENSION_KEYS.map(key => ({
      id: key,
      label: DIMENSION_LABELS[key] || key,
      text: false,
      getValue: col => col.dimensions.find(d => d.key === key)?.value,
    })),
    { id: "demo", label: "Demonstrated skills", text: true, getValue: col => col.skills.demonstrated.join(", ") || null },
    { id: "claimed", label: "Profile skills", text: true, getValue: col => col.skills.claimed.join(", ") || null },
    { id: "placement", label: "Placement best", text: false, getValue: col => col.placement },
    { id: "labs", label: "Lab completions", text: false, getValue: col => col.completions },
    { id: "hours", label: "Weekly hours", text: false, getValue: col => col.weekly },
  ];

  const tableData = metricRows.map(r => ({ label: r.label, rowId: r.id }));

  const tableColumns = [
    {
      accessorKey: "label",
      header: "Compare",
      cell: ({ getValue }) => <span className="text-muted font-medium">{getValue()}</span>,
    },
    ...columnsData.map(col => ({
      id: col.id,
      header: () => (
        <div className="text-center min-w-[7rem]">
          <span className="text-caption text-muted block">#{col.rank}</span>
          <Link
            href={`/company/talent/${col.developerId}${projectId ? `?projectId=${projectId}` : ""}`}
            className="font-medium tracking-tight hover:text-primary hover:underline"
          >
            {col.name}
          </Link>
        </div>
      ),
      cell: ({ row }) => {
        const spec = metricRows[row.index];
        const val = spec.getValue(col);
        if (spec.text) {
          return <span className="text-body-sm text-center block px-1">{val || "—"}</span>;
        }
        return <div className="flex justify-center"><ScoreCell value={val} /></div>;
      },
    })),
  ];

  const table = useLegacyTable({
    data: tableData,
    columns: tableColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-2" data-count-up-ignore>
      <div className="md:hidden">
        <CandidateCompareMobile matches={matches} projectId={projectId} />
      </div>
      <DataCard className="hidden md:block p-0 overflow-hidden" padding="none">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-card border-b border-border/50">
              {table.getHeaderGroups().map(hg => (
                <tr key={hg.id}>
                  {hg.headers.map(header => (
                    <th
                      key={header.id}
                      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted first:sticky first:left-0 first:z-20 first:bg-card first:min-w-[9rem]"
                    >
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map(row => (
                <tr key={row.id} className="border-b border-border/40 last:border-0 hover:bg-muted/20">
                  {row.getVisibleCells().map(cell => (
                    <td
                      key={cell.id}
                      className="px-4 py-3 align-middle first:sticky first:left-0 first:z-10 first:bg-card first:font-medium first:text-muted"
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DataCard>
    </div>
  );
}