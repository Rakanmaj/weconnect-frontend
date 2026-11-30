import { useState } from "react";
import { Sparkles } from "lucide-react";
import { LoadingProfile } from "@/components/account/profile-tools";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api, useResource } from "@/lib/api";
import { AuthError } from "@/lib/auth";

const fieldLabels = {
  skills: "Skills",
  bio: "Bio",
  career_goals: "Career goals",
  preferred_position: "Preferred position",
};

function formatPreview(field, value) {
  if (field === "skills") {
    try {
      const list = JSON.parse(value);
      return Array.isArray(list) ? list.join(", ") : value;
    } catch {
      return value;
    }
  }
  return value;
}

export function ProfileSuggestionsPanel({ onApplied }) {
  const resource = useResource("/profile/suggestions");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState("");

  const pending = (resource.data?.items || []).filter(row => row.status === "pending");

  async function generate() {
    setGenerating(true);
    setError("");
    setMessage("");
    try {
      const result = await api("/profile/suggestions/generate", { method: "POST", body: {} });
      setMessage(result.message || "");
      await resource.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function decide(id, accept) {
    setBusyId(id);
    setError("");
    try {
      await api(`/profile/suggestions/${id}/decide`, { method: "POST", body: { accept } });
      await resource.reload();
      if (accept && onApplied) await onApplied();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  if (!resource.data) return <LoadingProfile error={resource.error} />;

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-h3 text-foreground flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Evidence-backed suggestions
            </h2>
            <p className="mt-1 text-body-sm text-muted">
              Compare suggestions with your current profile. Applying a change returns an approved profile to review.
            </p>
          </div>
          <Button variant="secondary" size="sm" loading={generating} onClick={generate}>
            Generate suggestions
          </Button>
        </div>
        <AuthError message={error} />
        {message && <p role="status" className="text-body-sm text-muted">{message}</p>}
        {!pending.length ? (
          <p className="text-body-sm text-muted">No pending suggestions. Run generate after you complete challenges or assessments.</p>
        ) : (
          <ul className="space-y-4">
            {pending.map(row => (
              <li key={row.id} className="rounded-xl border border-border bg-surface p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge>{fieldLabels[row.field] || row.field}</Badge>
                  <span className="text-caption text-muted">{row.source === "ai" ? "AI wording" : "Verified evidence"}</span>
                </div>
                <dl className="space-y-2 text-body-sm text-muted whitespace-pre-wrap break-words">
                  <div><dt className="font-medium">Current</dt><dd>{formatPreview(row.field, row.original_value) || "Empty"}</dd></div>
                  <div><dt className="font-medium">Suggested</dt><dd>{formatPreview(row.field, row.suggested_value)}</dd></div>
                </dl>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" loading={busyId === row.id} onClick={() => decide(row.id, true)}>
                    Accept
                  </Button>
                  <Button size="sm" variant="secondary" disabled={busyId === row.id} onClick={() => decide(row.id, false)}>
                    Reject
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
