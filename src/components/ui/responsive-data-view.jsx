import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { getCoreRowModel, useLegacyTable } from "@tanstack/react-table/legacy";
import { flexRender } from "@tanstack/react-table/flex-render";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/common";

/**
 * Desktop: TanStack table. Mobile: stacked cards built from column defs.
 * columns: { id, header, cell(row), mobile?: boolean — hide on mobile card summary }
 */
export function ResponsiveDataView({
  data,
  columns,
  searchPlaceholder = "Search...",
  searchKeys = [],
  emptyState,
  getRowId,
  className,
}) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    if (!search.trim() || !searchKeys.length) return data;
    const q = search.toLowerCase();
    return data.filter(row =>
      searchKeys.some(key => String(row[key] ?? "").toLowerCase().includes(q)),
    );
  }, [data, search, searchKeys]);

  const tableColumns = useMemo(
    () =>
      columns.map(col => ({
        id: col.id || col.key,
        header: () => col.header,
        cell: ({ row }) => col.cell(row.original),
      })),
    [columns],
  );

  const table = useLegacyTable({
    data: filtered,
    columns: tableColumns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: getRowId ? row => getRowId(row) : undefined,
  });

  if (!data.length) {
    return emptyState ? (
      <EmptyState {...emptyState} className="border border-slate-200 bg-white shadow-sm" />
    ) : (
      <p className="text-body-sm text-slate-500">No results.</p>
    );
  }

  return (
    <div className={className}>
      {searchKeys.length > 0 && (
        <div className="relative mb-4 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-11 pl-9 border-slate-200 bg-white"
          />
        </div>
      )}

      {/* Mobile cards */}
      <ul className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <li className="text-body-sm text-slate-500 py-8 text-center">No matches for your search.</li>
        ) : (
          filtered.map((row, i) => (
            <li key={getRowId?.(row) ?? i} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
              {columns
                .filter(col => col.mobile !== false)
                .map(col => (
                  <div key={col.id || col.key} className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 mb-0.5">{col.header}</p>
                    <div className="text-sm text-slate-900">{col.cell(row)}</div>
                  </div>
                ))}
            </li>
          ))
        )}
      </ul>

      {/* Desktop table */}
      <div className="hidden md:block rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80">
              {table.getHeaderGroups().map(hg => (
                <tr key={hg.id}>
                  {hg.headers.map(header => (
                    <th key={header.id} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-500">
                    No matches for your search.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map(row => (
                  <tr key={row.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50">
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="px-4 py-3 align-middle text-slate-900">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}