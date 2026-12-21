import { ActionMarker } from "@/components/layout/action-indicators";
import { useState } from "react";
import Link from "@/router";
import { Clock, CheckCircle2, AlertCircle, XCircle, FileText } from "lucide-react";
import { PageHeader, SectionHeader } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/ui/data-card";
import { StatusBadge } from "@/components/ui/status-badges";
import { AuthError, useAuth } from "@/lib/auth";
import { api, useResource, verificationLabel } from "@/lib/api";
import { EmailNotice, FileUpload, LoadingProfile } from "./profile-tools";

export function AccountVerification({ role }) {
  const { data, error, setError, reload } = useResource("/profile",{live:true});
  const { refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!data) return <LoadingProfile error={error} />;
  const status = data.verification.status;
  const Icon = { verified: CheckCircle2, pending: Clock, rejected: XCircle }[status] || AlertCircle;
  const edit = role === "developer" ? "/developer/onboarding" : "/company/profile";
  async function submit() {
    setBusy(true);
    setError("");
    try {
      await api("/profile/submit", { method: "POST", body: {} });
      await reload();
      await refreshUser();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const statusCopy = {
    draft: "Complete your profile and upload the required documents, then submit for review.",
    pending: "Your submission is in the admin review queue.",
    verified: "Your account has been approved. Performance verification is earned separately on the platform.",
    "more-info": "Please address the reviewer feedback and submit your updated information.",
    rejected: "Review the feedback, correct your information, and submit again.",
  }[status];

  return (
    <div className="mx-auto min-w-0 max-w-3xl space-y-6">
      <PageHeader
        title={role === "developer" ? "Account verification" : "Company verification"}
        description="Track the review of your submitted information and documents."
      />
      <EmailNotice />
      <AuthError message={error} />

      <DataCard className="text-center">
        <div
          className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border ${
            status === "verified" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"
          }`}
        >
          <Icon className="h-8 w-8" />
        </div>
        <div className="mb-4 flex items-center justify-center gap-2"><StatusBadge status={verificationLabel(status)} /><ActionMarker actionKey="verification-info"/></div>
        <p className="mx-auto max-w-lg text-body-sm text-slate-600">{statusCopy}</p>
        {data.verification.feedback && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-left">
            <p className="mb-1 text-sm font-medium text-slate-900">Reviewer feedback</p>
            <p className="whitespace-pre-wrap break-words text-body-sm text-slate-700">{data.verification.feedback}</p>
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button variant="secondary" asChild className="min-h-11">
            <Link href={edit}>Edit profile</Link>
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            className="min-h-11"
            onClick={async () => {
              setError("");
              try {
                await reload();
                await refreshUser();
              } catch (err) {
                setError(err.message);
              }
            }}
          >
            Refresh status
          </Button>
          {!["pending", "verified"].includes(status) && (
            <Button loading={busy} className="min-h-11" onClick={submit}>
              Submit for review
            </Button>
          )}
          {status === "verified" && (
            <Button asChild className="min-h-11">
              <Link href={role === "developer" ? "/developer/career-path" : "/company/dashboard"}>
                {role === "developer" ? "Choose career path" : "Go to dashboard"}
              </Link>
            </Button>
          )}
        </div>
      </DataCard>

      <DataCard>
        <SectionHeader title="Submitted information" />
        <dl className="space-y-3 text-sm">
          {[
            ["Name", role === "developer" ? data.user.name : data.profile.name],
            ["Email", data.ownerEmail || data.user.email],
            ["Location", data.profile.location],
            ["Submitted", data.verification.submittedAt ? new Date(data.verification.submittedAt).toLocaleString() : "Not submitted"],
          ].map(([key, value]) => (
            <div key={key} className="grid gap-1 sm:grid-cols-2">
              <dt className="text-slate-500">{key}</dt>
              <dd className="break-all text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 space-y-2">
          {data.files.map(file => (
            <a
              key={file.id}
              href={"/api/files/" + file.id}
              className="flex items-center gap-2 break-all text-sm text-primary underline"
            >
              <FileText className="h-4 w-4 shrink-0" />
              {file.name}
            </a>
          ))}
        </div>
      </DataCard>

      <DataCard>
        <FileUpload
          kind={role === "developer" ? "identity" : "registration"}
          title={role === "developer" ? "Additional verification document" : "Business registration document"}
          files={data.files}
          onChange={async () => {
            await reload();
            await refreshUser();
          }}
        />
      </DataCard>

      {data.history.length > 0 && (
        <DataCard>
          <SectionHeader title="Review history" />
          <ol className="space-y-4">
            {data.history.map((event, index) => (
              <li key={index} className="border-l-2 border-slate-200 pl-4 text-sm">
                <p className="font-medium text-slate-900">{verificationLabel(event.status)}</p>
                <p className="text-body-sm text-slate-500">{new Date(event.createdAt).toLocaleString()}</p>
                <p className="whitespace-pre-wrap break-words text-body-sm text-slate-700">{event.feedback}</p>
              </li>
            ))}
          </ol>
        </DataCard>
      )}
    </div>
  );
}