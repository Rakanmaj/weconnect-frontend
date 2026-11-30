import Link from "@/router";
import { Briefcase, FolderKanban, Plus, Sparkles } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/common";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { AuthError, useAuth } from "@/lib/auth";
import { canUseCompanyPath } from "@/lib/company-access";
import { useResource } from "@/lib/api";
import { ProjectStatusBadge } from "@/components/ui/project-status-badge";

export default function CompanyProjectsPage() {
  const { user } = useAuth();
  const live = useResource("/company/projects");
  const items = live.data?.items ?? [];
  const active = items.filter(p => String(p.status).toLowerCase() === "active").length;
  const matched = items.filter(p => String(p.status).toLowerCase() === "matched").length;

  return (
    <>
      <PageHeader
        title="Projects"
        description="Manage training, paid, and hiring challenge projects."
        action={
          canUseCompanyPath(user, "/company/projects/new") && (
            <Button asChild className="min-h-11">
              <Link href="/company/projects/new">
                <Plus className="h-4 w-4" />
                Create project
              </Link>
            </Button>
          )
        }
      />

      <AuthError message={live.error} />

      {!!items.length && (
        <div className="mb-8 grid gap-3 sm:grid-cols-3">
          <StatCard label="Total projects" value={items.length} icon={FolderKanban} accent="primary" />
          <StatCard label="Active" value={active} icon={Briefcase} accent="teal" change={matched ? `${matched} matched` : undefined} />
          <StatCard label="In pipeline" value={matched + active} icon={Sparkles} accent="navy" change="Matching & delivery" />
        </div>
      )}

      {live.data && !items.length ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a draft project to define skills, budget, and matching criteria."
          action={
            canUseCompanyPath(user, "/company/projects/new") ? (
              <Button asChild size="sm">
                <Link href="/company/projects/new">Create project</Link>
              </Button>
            ) : undefined
          }
          className="border-slate-200 bg-white shadow-sm"
        />
      ) : (
        <ul className="space-y-3">
          {items.map(project => (
            <li key={project.id}>
              <Link
                href={`/company/projects/${project.id}`}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-tight text-slate-900 truncate">{project.title}</p>
                  <p className="text-body-sm text-slate-500 mt-0.5 capitalize">
                    {project.delivery_mode?.replaceAll("-", " ")} · {project.project_type?.replaceAll("-", " ")}
                  </p>
                </div>
                <ProjectStatusBadge status={project.status} className="self-start sm:self-center" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}