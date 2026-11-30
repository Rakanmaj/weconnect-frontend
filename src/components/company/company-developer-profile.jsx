import { notFound } from "@/router";
import { Download, ExternalLink, GraduationCap, MapPin, Clock } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/ui/data-card";
import { SkillTag } from "@/components/ui/skill-tag";
import { LevelBadge, SkillBadge, StatusBadge } from "@/components/ui/status-badges";
import { LoadingProfile } from "@/components/account/profile-tools";
import { useResource, verificationLabel } from "@/lib/api";

function externalProps(href) {
  if (!href) return null;
  return { href, target: "_blank", rel: "noreferrer noopener" };
}

export function CompanyDeveloperProfile({ developerId, matchContext, headerExtra }) {
  const resource = useResource(`/company/talent/${developerId}`);

  if (resource.error) {
    if (/not found/i.test(resource.error)) notFound();
    return <LoadingProfile error={resource.error} />;
  }
  if (!resource.data) return <LoadingProfile />;

  const { developer, skills, growth, files, cv } = resource.data;
  const demonstratedSet = new Set((skills.demonstrated || []).map(s => s.toLowerCase()));

  const profileSkills = (skills.platform?.length ? skills.platform : (skills.claimed || []).map(name => ({
    name,
    level: demonstratedSet.has(String(name).toLowerCase()) ? "Level 2" : "Profile",
    verified: demonstratedSet.has(String(name).toLowerCase()),
  })));

  return (
    <div className="space-y-6">
      <DataCard>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4 min-w-0">
            <Avatar name={developer.name} size="lg" className="h-16 w-16 text-lg shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">{developer.name}</h1>
                {developer.overallLevel != null && <LevelBadge level={developer.overallLevel} />}
                <StatusBadge status={verificationLabel(developer.verificationStatus)} />
              </div>
              <p className="mt-1 text-body-sm text-slate-600">
                {developer.careerPath || developer.preferredPosition || "Developer"}
              </p>
              <ProfileMeta developer={developer} />
            </div>
          </div>
          <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
            {headerExtra}
            {cv?.available && cv.fileId && (
              <Button size="sm" variant="secondary" className="min-h-10 w-full sm:w-auto" asChild>
                <a href={`/api/company/talent/${developerId}/cv`} download>
                  <Download className="h-4 w-4 mr-2" />
                  Download CV
                </a>
              </Button>
            )}
          </div>
        </div>
        {developer.bio && <p className="mt-4 text-body-sm text-slate-700 leading-relaxed">{developer.bio}</p>}
      </DataCard>

      {matchContext}

      <div className="grid gap-6 lg:grid-cols-2">
        <DataCard>
          <h2 className="mb-3 text-sm font-semibold tracking-tight text-slate-900">Skills</h2>
          <p className="mb-3 text-caption text-slate-500">Platform-verified skills show lab progress; others are from the profile.</p>
          <div className="flex flex-wrap gap-1.5">
            {profileSkills.length ? (
              profileSkills.map(skill =>
                skill.level && skill.level !== "Profile" ? (
                  <SkillBadge key={skill.name} name={skill.name} level={skill.level} verified={skill.verified} />
                ) : (
                  <SkillTag key={skill.name} name={skill.name} demonstrated={skill.verified} />
                ),
              )
            ) : (
              <p className="text-body-sm text-slate-500">No skills listed yet.</p>
            )}
          </div>
          {skills.demonstrated?.length > 0 && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-body-sm text-slate-800">
              <span className="font-medium text-emerald-900">Demonstrated on WeConnect:</span>{" "}
              {skills.demonstrated.join(", ")}
            </div>
          )}
        </DataCard>

        <DataCard>
          <h2 className="mb-3 text-sm font-semibold tracking-tight text-slate-900">Links & documents</h2>
          <div className="flex flex-wrap gap-2">
            {developer.github && (
              <Button size="sm" variant="secondary" asChild>
                <a {...externalProps(developer.github)}>GitHub <ExternalLink className="h-3 w-3 ml-1" /></a>
              </Button>
            )}
            {developer.linkedin && (
              <Button size="sm" variant="secondary" asChild>
                <a {...externalProps(developer.linkedin)}>LinkedIn <ExternalLink className="h-3 w-3 ml-1" /></a>
              </Button>
            )}
            {developer.portfolio && (
              <Button size="sm" variant="secondary" asChild>
                <a {...externalProps(developer.portfolio)}>Portfolio <ExternalLink className="h-3 w-3 ml-1" /></a>
              </Button>
            )}
          </div>
          {files?.length > 0 && (
            <ul className="mt-4 space-y-2 text-body-sm text-slate-700">
              {files.map(file => (
                <li key={file.id} className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2">
                  <span className="truncate capitalize">{file.kind}: {file.name}</span>
                  {file.kind === "cv" ? (
                    <a href={`/api/company/talent/${developerId}/cv`} className="text-primary text-sm font-medium shrink-0" download>
                      Open
                    </a>
                  ) : (
                    <span className="text-caption text-slate-400 shrink-0">On platform</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </DataCard>
      </div>

      {(developer.education?.length > 0 || growth?.assessments?.length > 0) && (
        <ProfileEducation developer={developer} growth={growth} />
      )}
    </div>
  );
}

function ProfileMeta({ developer }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-slate-500">
      {developer.location && (
        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{developer.location}</span>
      )}
      {developer.weeklyHours != null && (
        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{developer.weeklyHours} hrs/week</span>
      )}
      {developer.yearsExperience != null && (
        <span>{developer.yearsExperience} yrs experience</span>
      )}
      {developer.challengesPassed > 0 && (
        <span>{developer.challengesPassed} labs passed</span>
      )}
    </div>
  );
}

function ProfileEducation({ developer, growth }) {
  return (
    <DataCard>
      <h2 className="mb-3 text-sm font-semibold tracking-tight text-slate-900">Education & assessments</h2>
      {developer.education?.length > 0 && (
        <ul className="space-y-3 mb-4">
          {developer.education.map((ed, i) => (
            <li key={i} className="flex gap-2 text-body-sm text-slate-700">
              <GraduationCap className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
              <span>
                {[ed.degree, ed.field].filter(Boolean).join(" in ")} — {ed.institution}
                {(ed.startYear || ed.endYear) && ` (${[ed.startYear, ed.endYear].filter(Boolean).join("–")})`}
              </span>
            </li>
          ))}
        </ul>
      )}
      {growth?.assessments?.length > 0 && (
        <ul className="text-body-sm text-slate-600 space-y-1">
          {growth.assessments.map((row, i) => (
            <li key={i}>
              {row.title}: {row.bestScore != null ? `${row.bestScore}%` : "—"}
            </li>
          ))}
        </ul>
      )}
    </DataCard>
  );
}