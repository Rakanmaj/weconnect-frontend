import Link from "@/router";
import { GitHubConnection } from "@/components/github-connection";
import { LoadingProfile } from "@/components/account/profile-tools";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionHeader } from "@/components/ui/common";
import { DataCard } from "@/components/ui/data-card";
import { useResource } from "@/lib/api";

export function GitHubSignup({ company = false }) {
  const status = useResource("/github/status", {live:true});
  const next = company ? "/company/verification?status=pending" : "/developer/onboarding?step=1";

  return <div className="mx-auto max-w-2xl">
    <PageHeader title="Connect GitHub"
      description={company ? "Connect your organization's GitHub account to publish purchased source." : "Connect your personal GitHub account to publish and submit milestones."}/>
    <DataCard className="space-y-4">
      {status.data
        ? <GitHubConnection status={status.data} company={company} context="signup"/>
        : <LoadingProfile error={status.error}/>}
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <Button asChild variant={status.data?.available && !status.data?.login ? "secondary" : "primary"}>
          <Link href={next}>{status.data?.available && !status.data?.login ? "Skip for now" : "Continue setup"}</Link>
        </Button>
        {status.data?.available && !status.data.login && <p className="text-sm text-muted">You can connect from Settings later.</p>}
      </div>
    </DataCard>
  </div>;
}

export function GitHubSettings({ company = false }) {
  const status = useResource("/github/status", {live:true});
  return <DataCard>
    <SectionHeader title="GitHub" description={company ? "Connect your organization's GitHub account." : "Connect your personal GitHub account for milestone publishing."}/>
    {status.data ? <GitHubConnection status={status.data} company={company} context="settings"/> : <LoadingProfile error={status.error}/>}
  </DataCard>;
}
