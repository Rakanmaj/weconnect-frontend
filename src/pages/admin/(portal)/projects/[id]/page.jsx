import { notFound } from "@/router";
import Link from "@/router";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/common";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badges";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar } from "@/components/ui/avatar";
import { LoadingProfile } from "@/components/account/profile-tools";
import { useResource } from "@/lib/api";
import { formatDate } from "@/lib/utils";

function personName(row) {
  return [row.first_name, row.last_name].filter(Boolean).join(" ") || "Developer";
}

export default function AdminProjectDetailPage({ params }) {
  const { id } = params;
  const { data, error } = useResource(`/admin/operations/projects/${id}`);
  if (error?.includes("not found") || error?.includes("404")) notFound();
  if (!data) return <LoadingProfile error={error} />;

  const { project, milestones, assignments, submissions, evaluations } = data;
  const statusLabel = {
    draft: "Draft",
    ready: "Ready to match",
    matched: "Matched",
    active: "In progress",
    closed: "Closed",
  }[project.status] || project.status;

  return (
    <>
      <Link href="/admin/projects" className="inline-flex items-center gap-1 text-body-sm text-muted hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> Back to projects
      </Link>
      <PageHeader
        title={project.title}
        description={`${project.company_name} · ${project.project_type}`}
        action={<StatusBadge status={statusLabel} />}
      />

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap">
          {["overview", "developers", "submissions", "evaluations"].map(tab => (
            <TabsTrigger key={tab} value={tab} className="capitalize">
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardContent className="pt-6 grid sm:grid-cols-2 gap-4 text-body-sm">
              <div>
                <p className="text-caption">Deadline</p>
                <p className="text-label">{project.deadline || "—"}</p>
              </div>
              <div>
                <p className="text-caption">Career path</p>
                <p className="text-label">{project.career_path || "—"}</p>
              </div>
              <div>
                <p className="text-caption">Milestones</p>
                <p className="text-label">{milestones?.length ?? 0}</p>
              </div>
              <div>
                <p className="text-caption">Created</p>
                <p className="text-label">{project.created_at ? formatDate(project.created_at) : "—"}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="developers">
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b bg-surface">
                  <th className="p-4">Developer</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {(assignments || []).map(row => (
                  <tr key={row.id} className="border-b">
                    <td className="p-4">
                      <span className="flex items-center gap-2">
                        <Avatar name={personName(row)} size="sm" />
                        {personName(row)}
                      </span>
                    </td>
                    <td className="p-4 capitalize">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </TabsContent>

        <TabsContent value="submissions">
          <Card>
            <CardContent className="pt-6 space-y-3 text-body-sm">
              {!submissions?.length ? (
                <p className="text-muted">No milestone submissions yet.</p>
              ) : (
                submissions.map(row => (
                  <div key={row.id} className="flex justify-between gap-3 border-b border-border pb-2 last:border-0">
                    <span className="capitalize">{row.status}</span>
                    <span className="text-caption">v{row.version ?? 1}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evaluations">
          <Card>
            <CardContent className="pt-6 space-y-3 text-body-sm">
              {!evaluations?.length ? (
                <p className="text-muted">No published evaluations.</p>
              ) : (
                evaluations.map(row => (
                  <div key={row.match_id} className="border-b border-border pb-2 last:border-0">
                    <p className="font-medium">{row.score}% · {row.outcome}</p>
                    <p className="text-caption">{row.published_at ? formatDate(row.published_at) : ""}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}