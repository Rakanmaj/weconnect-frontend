import { useState } from "react";
import { useSearchParams } from "@/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthError } from "@/lib/auth";
import { api } from "@/lib/api";

export function GitHubConnection({ status, assignmentId, purchaseId, company=false, context }) {
  const [organization,setOrganization]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const callback=useSearchParams().get("github");
  if (!status) return null;
  if (!status.available) return <p className="text-sm text-muted">GitHub publishing is awaiting WeConnect&rsquo;s GitHub App setup.</p>;
  if (status.login && !status.reconnectForInvites) return <p className="text-sm font-medium">GitHub connected as {status.login}</p>;

  async function connect() {
    setError("");
    setBusy(true);
    const tab=context ? null : window.open("about:blank","_blank");
    if (tab) tab.opener=null;
    try {
      const {url}=await api("/github/connect",{method:"POST",body:{
        context,...(company?{organization:status.login || organization.trim(),purchaseId}:{assignmentId}),
      }});
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (err) {
      tab?.close();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-2">
    {callback==="connect-error"&&<AuthError message="GitHub could not connect. Install the app on the correct account and confirm you have permission to manage it."/>}
    <AuthError message={error}/>
    {status.reconnectForInvites&&<p className="text-sm text-muted">
      GitHub is connected as {status.login}. Reconnect as an organization owner to receive milestone invitations.
    </p>}
    {company&&!status.login&&<label className="block text-sm">GitHub organization<Input value={organization}
      onChange={event=>setOrganization(event.target.value)} placeholder="your-organization" maxLength={39}/></label>}
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="secondary" asChild><a href={status.installUrl} target="_blank" rel="noreferrer">Install GitHub App</a></Button>
      <Button type="button" variant="secondary" disabled={busy || (company&&!status.login&&!organization.trim())} onClick={connect}>
        {status.reconnectForInvites ? "Reconnect GitHub" : "Connect GitHub"}
      </Button>
    </div>
  </div>;
}
