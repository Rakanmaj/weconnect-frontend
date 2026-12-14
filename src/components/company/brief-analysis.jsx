import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

const fields = {
    careerPath: "Developer role",
    difficulty: "Difficulty",
    weeklyHours: "Weekly hours",
    skills: "Required skills",
    functional: "Functional requirements",
    technical: "Technical requirements",
};

function changedFields(suggestion, draft) {
    return Object.entries(fields).flatMap(([field, label]) => {
        const value = suggestion[field];
        if (value == null) return [];
        const text = Array.isArray(value) ? value.join(field === "skills" ? ", " : "\n") : value;
        if (String(text).trim() === String(draft[field] ?? "").trim()) return [];
        return [{ field, label, text }];
    });
}

export function BriefAnalysis({ draft, onApply }) {
    const [suggestions, setSuggestions] = useState([]);
    const [selected, setSelected] = useState([]);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    async function analyze() {
        setBusy(true);
        setError("");
        setNotice("");
        setSuggestions([]);
        setSelected([]);
        try {
            const result = await api("/company/projects/analyze-brief", { method: "POST", body: draft });
            if (!result.suggestion) {
                setNotice(result.reason === "invalid-response"
                    ? "AI analysis returned no usable suggestions. Try again or continue editing your draft."
                    : "AI analysis is temporarily unavailable. You can edit and publish the brief manually.");
                return;
            }
            const changes = changedFields(result.suggestion, draft);
            setSuggestions(changes);
            if (!changes.length) setNotice("AI analysis found no changes to suggest.");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    return <section aria-label="AI brief analysis" className="space-y-3 rounded-lg border border-border bg-surface p-4">
        <h2 className="font-semibold">AI brief analysis</h2>
        <p className="text-body-sm text-muted">Review suggestions for the role, skills, requirements, difficulty and workload.</p>
        <Button type="button" variant="secondary" size="sm" loading={busy}
            disabled={draft.title.trim().length < 3 || draft.description.trim().length < 10} onClick={analyze}>
            <Sparkles className="h-4 w-4" aria-hidden="true"/>
            {suggestions.length || notice || error ? "Analyze again" : "Analyze project brief"}
        </Button>
        {busy && <p role="status" className="text-body-sm text-muted">Analyzing your brief…</p>}
        {notice && <p role="status" className="text-body-sm text-muted">{notice}</p>}
        {error && <p role="alert" className="text-body-sm text-red-700">{error}</p>}
        {!!suggestions.length && <>
            <fieldset className="space-y-3">
                <legend className="mb-2 text-body-sm">Select the changes you want to apply</legend>
                {suggestions.map(({ field, label, text }) => <label key={field} className="flex gap-3 rounded-md border border-border bg-card p-3">
                    <input type="checkbox" className="mt-1 self-start" checked={selected.includes(field)}
                        onChange={event => setSelected(event.target.checked ? [...selected, field] : selected.filter(key => key !== field))}/>
                    <span className="min-w-0 space-y-1 text-body-sm">
                        <span className="block font-medium">{label}</span>
                        <span className="block whitespace-pre-wrap break-words text-muted">Current: {draft[field] || "Empty"}</span>
                        <span className="block whitespace-pre-wrap break-words">Suggested: {text}</span>
                    </span>
                </label>)}
            </fieldset>
            <Button type="button" size="sm" disabled={!selected.length} onClick={() => onApply(Object.fromEntries(
                suggestions.filter(change => selected.includes(change.field)).map(({ field, text }) => [field, text])
            ))}>Apply selected suggestions</Button>
        </>}
    </section>;
}
