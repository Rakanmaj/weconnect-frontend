import { useRouter, useSearchParams } from "@/router";
import { Suspense, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader, FormField } from "@/components/ui/common";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProgressBar } from "@/components/ui/progress";
import { usePlatformSettings } from "@/lib/platform-settings";
import { formatCurrency, isPaidProjectType, CAREER_PATHS } from "@/lib/platform-config";
import { api, useResource } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { LoadingProfile } from "@/components/account/profile-tools";
import { BriefAnalysis } from "@/components/company/brief-analysis";
const STEPS = [
    "Project type",
    "Role & skills",
    "Description",
    "Requirements",
    "Technologies",
    "Timeline",
    "Workload",
    "Budget",
    "Review",
    "Submit",
];
function WizardContent({ initial }) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const { project, brief } = initial || {};
    const stepParam = Number(searchParams.get("step"));
    const step = Number.isInteger(stepParam) && stepParam >= 1 && stepParam <= 10 ? stepParam : 1;
    const [saved, setSaved] = useState(project);
    const [projectType, setProjectType] = useState(({ paid: "Paid Project", training: "Training Project", hiring: "Hiring Challenge" })[project?.project_type] || "Paid Project");
    const [role, setRole] = useState(brief?.career_path || "Full-Stack Developer");
    const [skills, setSkills] = useState(brief?.skills?.join(", ") ?? "React, Node.js, PostgreSQL");
    const [title, setTitle] = useState(project?.title ?? "Customer Support Management Dashboard");
    const [description, setDescription] = useState(brief?.summary ?? "Build a customer support management dashboard to track tickets, assign agents, monitor SLA performance, and generate reports.");
    const [functional, setFunctional] = useState(brief?.functional_requirements ?? "Create, assign and resolve tickets\nMonitor SLA performance\nProvide agent, lead and admin views");
    const [technical, setTechnical] = useState(brief?.technical_requirements ?? "React dashboard with authenticated sessions\nNode.js REST API backed by PostgreSQL");
    const [deliverables, setDeliverables] = useState(brief?.deliverables ?? "Deployed preview\nTechnical summary\nDemo recording");
    const [technologies, setTechnologies] = useState(brief?.stack?.join(", ") ?? "React, Node.js, PostgreSQL, REST APIs");
    const [duration, setDuration] = useState(project?.duration_weeks ?? 3);
    const [deadline, setDeadline] = useState(project?.deadline?.slice(0, 10) ?? "");
    const [difficulty, setDifficulty] = useState(brief?.difficulty || "Intermediate");
    const [workload, setWorkload] = useState(project?.weekly_hours ?? 20);
    const [budget, setBudget] = useState(brief?.budget ?? 5800);
    const [deliveryMode, setDeliveryMode] = useState(project?.delivery_mode ?? "solo");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);
    const { financialsFor, settings } = usePlatformSettings();
    const financials = useMemo(() => financialsFor(Number(budget) || 0), [budget, financialsFor]);
    const wizardUrl = (s, id = saved?.id) => `/company/projects/new?step=${s}${id ? `&draft=${id}` : ""}`;
    const goToStep = (s) => router.push(wizardUrl(s));
    const publishable = title.trim().length >= 3 && description.trim() && skills.trim() && functional.trim();
    const verified = user?.verificationStatus === "verified";
    const analysisDraft = {
        title, description, careerPath: role, skills, functional, technical, technologies, difficulty,
        durationWeeks: Number(duration) || null, weeklyHours: Number(workload) || null,
    };

    function applySuggestions(suggestion) {
        const setters = { careerPath: setRole, skills: setSkills, functional: setFunctional,
            technical: setTechnical, difficulty: setDifficulty, weeklyHours: setWorkload };
        for (const [field, value] of Object.entries(suggestion)) setters[field](value);
        setError("");
        setNotice("Suggestions applied. Use Back to edit, or save the updated draft.");
    }

    async function save(publish = false) {
        setBusy(true);
        setError("");
        setNotice("");
        try {
            const path = saved ? `/company/projects/${saved.id}` : "/company/projects";
            const body = {
                title, projectType, deliveryMode, careerPath: role, skills, description, functional, technical, deliverables, technologies,
                deadline: deadline || null, durationWeeks: Number(duration) || null, weeklyHours: Number(workload) || null, difficulty,
                budget: isPaidProjectType(projectType) ? Number(budget) : null, draft: true, revision: saved?.draft_revision,
            };
            const result = await api(path, { method: saved ? "PUT" : "POST", body });
            setSaved(result.project);
            if (publish) {
                await api(`/company/projects/${result.project.id}/publish`, {
                    method: "POST", body: { revision: result.project.draft_revision },
                });
                router.push(`/company/projects/${result.project.id}/matches`);
            } else {
                setNotice("Draft saved.");
                if (!saved) router.replace(wizardUrl(step, result.project.id));
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }
    return (<>
      <PageHeader title={saved ? "Edit project draft" : "Create project"} description={`Step ${step} of 10 · ${STEPS[step - 1]}`}/>

      <ProgressBar value={step} max={10} showLabel className="mb-8"/>

      <Card className="max-w-2xl">
        <CardContent className="pt-6">
          {error && <p className="mb-4 text-sm text-red-700" role="alert">{error}</p>}
          {notice && <p className="mb-4 text-sm text-teal" role="status">{notice}</p>}
          <fieldset disabled={busy}>
          {step === 1 && (<div className="space-y-3">
              <FormField label="Project title" required>
                <Input aria-label="Project title" maxLength={180} value={title} onChange={(e) => setTitle(e.target.value)}/>
              </FormField>
              <p className="text-label text-foreground mb-4">Who works the project</p>
              {[["solo", "Matched developers deliver independent assignments."], ["team", "Matched developers can collaborate while tracking their own milestones and submissions."]].map(([mode, copy]) => (<button key={mode} type="button" onClick={() => setDeliveryMode(mode)} className={`w-full rounded-[8px] border p-4 text-left mb-3 ${deliveryMode === mode ? "border-primary bg-blue-50" : "border-border"}`}>
                  <p className="text-label text-foreground">{mode === "solo" ? "Solo" : "Team"}</p>
                  <p className="text-caption mt-1">{copy}</p>
                </button>))}
              {["Training Project", "Paid Project", "Hiring Challenge"].map((type) => (<button key={type} type="button" onClick={() => setProjectType(type)} className={`w-full rounded-[8px] border p-4 text-left transition-colors ${projectType === type ? "border-primary bg-blue-50" : "border-border hover:bg-surface"}`}>
                  <p className="text-label text-foreground">{type}</p>
                  <p className="text-caption mt-1">
                    {type === "Training Project" && "Skill-building project with no paid-project payout"}
                    {type === "Paid Project" && "Record a budget for a deliverable the company will review."}
                    {type === "Hiring Challenge" && "Evaluate candidates through a scoped challenge"}
                  </p>
                </button>))}
            </div>)}

          {step === 2 && (<>
              <FormField label="Required developer type" required>
                <select value={role} onChange={(e) => setRole(e.target.value)} className="flex h-11 w-full rounded-[6px] border border-border bg-card px-3 text-sm">
                  {CAREER_PATHS.map((path) => (<option key={path}>{path}</option>))}
                </select>
              </FormField>
              <FormField label="Required skills" helper="Comma-separated" required>
                <Input value={skills} onChange={(e) => setSkills(e.target.value)}/>
              </FormField>
            </>)}

          {step === 3 && (<FormField label="Project description" required>
              <Textarea rows={5} value={description} onChange={(e) => setDescription(e.target.value)}/>
            </FormField>)}

          {step === 4 && (<>
              <FormField label="Functional requirements" helper="One per line" required>
                <Textarea rows={5} value={functional} onChange={(e) => setFunctional(e.target.value)}/>
              </FormField>
              <FormField label="Technical requirements" helper="One per line" required>
                <Textarea rows={5} value={technical} onChange={(e) => setTechnical(e.target.value)}/>
              </FormField>
              <FormField label="Expected deliverables" required>
                <Textarea rows={4} value={deliverables} onChange={(e) => setDeliverables(e.target.value)}/>
              </FormField>
            </>)}

          {step === 5 && (<FormField label="Required technologies" required>
              <Input value={technologies} onChange={(e) => setTechnologies(e.target.value)}/>
            </FormField>)}

          {step === 6 && (<>
              <FormField label="Duration" helper="Intended model is 2–4 weeks" required>
                <select value={duration} onChange={(e) => setDuration(e.target.value)} className="flex h-11 w-full rounded-[6px] border border-border bg-card px-3 text-sm">
                  {[...new Set([2, 3, 4, Number(duration)])].filter(Boolean).sort((a,b) => a-b).map(weeks => <option key={weeks} value={weeks}>{weeks} weeks</option>)}
                </select>
              </FormField>
              <FormField label="Deadline" required>
                <Input aria-label="Deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)}/>
              </FormField>
            </>)}

          {step === 7 && (<>
              <FormField label="Difficulty / complexity" required>
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="flex h-11 w-full rounded-[6px] border border-border bg-card px-3 text-sm">
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </FormField>
              <FormField label="Estimated weekly workload" required>
                <Input aria-label="Estimated weekly hours" type="number" min={1} max={80} value={workload} onChange={(e) => setWorkload(e.target.value)}/>
              </FormField>
            </>)}

          {step === 8 && (<>
              {isPaidProjectType(projectType) ? (<>
                  <FormField label="Project budget (USD)" required helper="This is the total project budget. WeConnect commission is taken from this amount, not added on top.">
                    <Input type="number" value={budget} onChange={(e) => setBudget(Number(e.target.value))}/>
                  </FormField>
                  <div className="rounded-[8px] border border-border p-4 space-y-2 text-body-sm mb-4">
                    <div className="flex justify-between"><span className="text-muted">Project Budget</span><span>{formatCurrency(financials.budget)}</span></div>
                    <div className="flex justify-between"><span className="text-muted">Developer payout if selected submission is purchased</span><span>{formatCurrency(financials.developerPayout)}</span></div>
                    <div className="flex justify-between"><span className="text-muted">WeConnect Platform Commission ({settings.projectCommissionPercentage}%)</span><span>{formatCurrency(financials.commissionAmount)}</span></div>
                    <div className="flex justify-between font-medium pt-2 border-t border-border"><span>Total Project Budget</span><span>{formatCurrency(financials.budget)}</span></div>
                  </div>
                  <p className="text-caption">The project records your budget for review.</p>
                </>) : (<p className="text-body-sm text-muted">
                  {projectType} does not use the paid-project commission model. No developer payout is shown.
                </p>)}
            </>)}

          {step === 9 && (<div className="space-y-4">
              <p className="text-body-sm text-muted">Review the brief before publishing.</p>
              <dl className="grid gap-2 text-body-sm">
                <div className="flex justify-between"><dt className="text-muted">Title</dt><dd className="text-foreground">{title}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Type</dt><dd className="text-foreground">{projectType}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Role</dt><dd className="text-foreground">{role}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Duration</dt><dd className="text-foreground">{duration} weeks</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Difficulty</dt><dd className="text-foreground">{difficulty}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Weekly hours</dt><dd className="text-foreground">{workload}</dd></div>
                {isPaidProjectType(projectType) && (<div className="flex justify-between"><dt className="text-muted">Budget</dt><dd className="text-foreground">{formatCurrency(financials.budget)}</dd></div>)}
              </dl>
              {verified && <BriefAnalysis key={JSON.stringify(analysisDraft)} draft={analysisDraft} onApply={applySuggestions}/>}
            </div>)}

          {step === 10 && (<div className="space-y-4">
              <p className="text-body-sm text-muted">
                Publish the brief to open matching. You can then review matches and send invitations.
              </p>
              {!verified && <p className="text-sm text-amber-800">Verify your company before publishing. You can save this project as a draft now.</p>}
              {!publishable && <p className="text-sm text-amber-800">Enter a title, description, skills and functional requirements to publish.</p>}
            </div>)}
          </fieldset>

          <div className="flex flex-wrap justify-between gap-3 mt-8 pt-6 border-t border-border">
            <Button variant="secondary" disabled={busy || step <= 1} onClick={() => goToStep(step - 1)}>
              <ChevronLeft className="h-4 w-4"/>
              Back
            </Button>
            <Button variant="secondary" disabled={busy || title.trim().length < 3} onClick={() => save()}>Save draft</Button>
            {step < 10 ? (<Button disabled={busy} onClick={() => goToStep(step + 1)}>
                Continue
                <ChevronRight className="h-4 w-4"/>
            </Button>) : (<Button loading={busy} disabled={!verified || !publishable} onClick={() => save(true)}>
                Publish project
              </Button>)}
          </div>
        </CardContent>
      </Card>
    </>);
}
export default function NewProjectPage() {
    return (<Suspense>
      <SelectDraft />
    </Suspense>);
}

function SelectDraft() {
    const id = useSearchParams().get("draft");
    return id ? <SavedDraft key={id} id={id}/> : <WizardContent/>;
}

function SavedDraft({ id }) {
    const { data, error } = useResource(`/company/projects/${id}`);
    if (!data) return <LoadingProfile error={error}/>;
    if (data.project.status !== "draft") return <LoadingProfile error="This project has already been published."/>;
    return <WizardContent initial={data}/>;
}
