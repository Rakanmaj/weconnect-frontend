import { ActionMarker } from "@/components/layout/action-indicators";
import { Card, CardContent } from "@/components/ui/card";

const statuses = {
  requested: "Waiting for developer confirmation",
  confirmed: "Meeting confirmed",
  "reschedule-requested": "New time requested",
  completed: "Code review completed",
  superseded: "New review needed after a milestone revision",
};

export function ProjectCodeReview({ meeting, children, actionKey }) {
  const joinable = ["requested", "confirmed"].includes(meeting?.status);
  return <Card id="code-review" className="scroll-mt-20"><CardContent className="space-y-3 pt-6">
    <h2 className="flex items-center gap-2 text-h3">Final code review<ActionMarker actionKey={actionKey}/></h2>
    {meeting && <>
      <p className="text-sm font-medium">{statuses[meeting.status]}</p>
      {meeting.status !== "superseded" && <p className="text-sm text-muted">{new Date(meeting.begins_at).toLocaleString()}</p>}
      {joinable && <a className="inline-block text-sm text-primary underline" href={meeting.meeting_url}
        target="_blank" rel="noreferrer">Open meeting link</a>}
    </>}
    {children}
  </CardContent></Card>;
}
