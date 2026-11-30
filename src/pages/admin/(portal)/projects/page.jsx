import Link from "@/router";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/common";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badges";
import { LoadingProfile } from "@/components/account/profile-tools";
import { useResource } from "@/lib/api";
import { formatDate } from "@/lib/utils";

const FILTERS = ["All", "draft", "ready", "matched", "active", "closed"];

function statusLabel(status) {
  const map = {
    draft: "Draft",
    ready: "Ready to match",
    matched: "Matched",
    active: "In progress",
    closed: "Closed",
  };
  return map[status] || status;
}

const columns = [
  {
    key: "title",
    header: "Project",
    cell: row => (
      <Link href={`/admin/projects/${row.id}`} className="font-medium text-primary hover:underline">
        {row.title}
      </Link>
    ),
  },
  { key: "company", header: "Company", cell: row => row.company },
  { key: "type", header: "Type", cell: row => row.project_type },
  {
    key: "match_count",
    header: "Matches",
    cell: row => row.match_count,
  },
  {
    key: "active_developers",
    header: "Active devs",
    cell: row => row.active_developers,
  },
  {
    key: "state",
    header: "Status",
    cell: row => <StatusBadge status={statusLabel(row.status)} />,
  },
  {
    key: "submissions",
    header: "Pending review",
    cell: row => row.submissions_pending ?? 0,
  },
  { key: "created", header: "Created", cell: row => (row.created_at ? formatDate(row.created_at) : "—") },
];

export default function AdminProjectsPage() {
  const [filter, setFilter] = useState("All");
  const resource = useResource("/admin/operations/projects");
  const data = useMemo(() => {
    const items = resource.data?.items || [];
    if (filter === "All") return items;
    return items.filter(row => row.status === filter);
  }, [resource.data, filter]);

  if (!resource.data) return <LoadingProfile error={resource.error} />;

  return (
    <>
      <PageHeader title="Projects" description="Live monitoring of company project lifecycle and delivery queues." />
      <DataTable
        data={data}
        columns={columns}
        searchKeys={["title", "company"]}
        searchPlaceholder="Search projects..."
        filters={
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="h-9 rounded-[6px] border border-border bg-card px-3 text-sm"
          >
            {FILTERS.map(f => (
              <option key={f} value={f}>
                {f === "All" ? "All" : statusLabel(f)}
              </option>
            ))}
          </select>
        }
      />
    </>
  );
}