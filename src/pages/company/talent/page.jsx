import Link from "@/router";
import { useMemo, useState } from "react";
import { Search, UserSearch } from "lucide-react";
import { AuthError } from "@/lib/auth";
import { EmptyState, PageHeader } from "@/components/ui/common";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { MatchScore } from "@/components/ui/progress";
import { SkillTag } from "@/components/ui/skill-tag";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FilterSelect } from "@/components/ui/filter-select";
import { LoadingProfile } from "@/components/account/profile-tools";
import { useCompanyMatchPool } from "@/lib/company-match-pool";

export default function CompanyTalentPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const pool = useCompanyMatchPool();

  const roles = useMemo(
    () => [...new Set(pool.developers.map(d => d.role).filter(Boolean))].sort(),
    [pool.developers],
  );

  const filtered = useMemo(
    () =>
      pool.developers.filter(dev => {
        const matchesSearch =
          dev.name.toLowerCase().includes(search.toLowerCase()) ||
          dev.skills.some(s => s.name.toLowerCase().includes(search.toLowerCase()));
        const matchesRole = roleFilter === "all" || dev.role === roleFilter;
        return matchesSearch && matchesRole;
      }),
    [pool.developers, search, roleFilter],
  );

  if (pool.loading) return <LoadingProfile error={pool.error} />;

  return (
    <>
      <PageHeader
        title="Talent Explorer"
        description="Developers surfaced from your project matches — invite and evaluate through live projects."
      />
      <AuthError message={pool.error} />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or skill..."
            className="h-11 border-slate-200 bg-white pl-9"
          />
        </div>
        <FilterSelect value={roleFilter} onChange={e => setRoleFilter(e.target.value)} aria-label="Filter by role" className="sm:w-56">
          <option value="all">All roles</option>
          {roles.map(role => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </FilterSelect>
      </div>

      {!filtered.length ? (
        <EmptyState
          icon={UserSearch}
          title={pool.projects.length ? "No matching developers" : "No talent pool yet"}
          description={
            pool.projects.length
              ? "Run matching on a project to populate verified developers here."
              : "Create and publish a project, then run matching to discover developers."
          }
          action={
            <Button asChild size="sm">
              <Link href="/company/projects">{pool.projects.length ? "Open projects" : "Create project"}</Link>
            </Button>
          }
          className="border-slate-200 bg-white shadow-sm"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map(dev => (
            <Card key={dev.id} className="border-slate-200 transition-colors hover:border-slate-300">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <Avatar name={dev.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/company/talent/${dev.id}`} className="text-h4 font-semibold tracking-tight text-slate-900 hover:text-primary hover:underline">
                          {dev.name}
                        </Link>
                        <p className="text-body-sm text-slate-500">
                          {dev.role} · {dev.matches.length} project match{dev.matches.length === 1 ? "" : "es"}
                        </p>
                      </div>
                      {dev.matchScore != null && <MatchScore score={dev.matchScore} size="sm" />}
                    </div>
                    <p className="mt-2 text-body-sm text-slate-500">{dev.availability}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {dev.skills.slice(0, 5).map(s => (
                        <SkillTag key={s.name} name={s.name} />
                      ))}
                    </div>
                    <Link href={`/company/talent/${dev.id}`} className="mt-4 inline-block">
                      <Button size="sm" className="min-h-10">
                        View profile
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}