import Link from "@/router";
import { useSearchParams, useRouter } from "@/router";
import { PageHeader, EmptyState } from "@/components/ui/common";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Briefcase } from "lucide-react";
import { useResource } from "@/lib/api";
import { EngagementCards, engagementTab } from "@/components/developer/project-assignment";
import { AuthError } from "@/lib/auth";
import { LoadingProfile } from "@/components/account/profile-tools";

const TABS = ["invitations", "active", "submitted", "completed", "not-completed"];

export default function DeveloperProjectsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tab = searchParams.get("tab") || "invitations";
  const live = useResource("/engagements");
  const loading = !live.data && !live.error;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Projects"
        description="Manage invitations, active work, and completed deliverables. Each assignment has its own work status."
      />
      <AuthError message={live.error} />

      <Tabs value={tab} onValueChange={(v) => router.push(`/developer/projects?tab=${v}`)}>
        <TabsList className="mb-0">
          {TABS.map((t) => (
            <TabsTrigger key={t} value={t} className="capitalize">
              {t.replace("-", " ")}
            </TabsTrigger>
          ))}
        </TabsList>

        {TABS.map((t) => {
          const count =
            live.data?.items.filter((item) => engagementTab(item, live.data) === t).length ?? 0;
          return (
            <TabsContent key={t} value={t}>
              {loading ? (
                <LoadingProfile />
              ) : (
                <>
                  <EngagementCards data={live.data} tab={t} />
                  {!live.error && count === 0 && (
                    <EmptyState
                      icon={Briefcase}
                      title="No projects"
                      description={`You have no ${t.replace("-", " ")} projects.`}
                      action={
                        t === "invitations" ? (
                          <Link href="/developer/dashboard" className="text-sm text-primary underline">
                            Back to dashboard
                          </Link>
                        ) : null
                      }
                    />
                  )}
                </>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}