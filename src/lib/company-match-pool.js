import { useEffect, useMemo, useState } from "react";
import { projectPerson } from "@/components/company/live-project";
import { displayScore } from "@/lib/matching-evidence";
import { api, useResource } from "@/lib/api";
import { isLiveProject } from "@/lib/demo-mode";

function parseSkills(skills) {
  if (Array.isArray(skills)) {
    return skills.map(s => (typeof s === "string" ? { name: s, verified: false } : s));
  }
  if (typeof skills === "string") {
    try {
      const parsed = JSON.parse(skills);
      if (Array.isArray(parsed)) return parsed.map(name => ({ name: String(name), verified: false }));
    } catch {
      /* ignore */
    }
    return skills
      .split(",")
      .map(s => s.trim())
      .filter(Boolean)
      .map(name => ({ name, verified: false }));
  }
  return [];
}

const STAGE_BY_STATUS = {
  matched: "Recommended",
  invited: "Interview Requested",
  expired: "Interview Requested",
  accepted: "Interview Scheduled",
  selected: "Offer",
  hired: "Hired",
  eliminated: "Rejected",
  declined: "Rejected",
};

export function matchStage(status) {
  return STAGE_BY_STATUS[(status || "").toLowerCase()] || "Recommended";
}

export function useCompanyMatchPool() {
  const projects = useResource("/company/projects");
  const [details, setDetails] = useState([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    const items = projects.data?.items?.filter(p => isLiveProject(p.id)) ?? [];
    if (!items.length) {
      setDetails([]);
      setLoadingDetails(false);
      return;
    }
    let cancelled = false;
    setLoadingDetails(true);
    setFetchError("");
    Promise.all(
      items.map(p =>
        api(`/company/projects/${p.id}`)
          .then(data => ({
            project: data.project,
            matches: data.matches || [],
            milestones: data.milestones || [],
            submissions: data.submissions || [],
          }))
          .catch(() => ({
            project: p,
            matches: [],
            milestones: [],
            submissions: [],
          })),
      ),
    ).then(rows => {
      if (!cancelled) {
        setDetails(rows);
        setLoadingDetails(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [projects.data]);

  const matches = useMemo(() => {
    const list = [];
    for (const row of details) {
      for (const match of row.matches) {
        list.push({
          ...match,
          projectId: row.project.id,
          projectTitle: row.project.title,
          stage: matchStage(match.status),
        });
      }
    }
    return list;
  }, [details]);

  const developers = useMemo(() => {
    const map = new Map();
    for (const match of matches) {
      const id = match.developer_id || match.developerId;
      if (!id) continue;
      const score = displayScore(match) ?? match.total_score;
      const entry = {
        id,
        name: projectPerson(match),
        role: match.career_path || "Developer",
        location: "—",
        skills: parseSkills(match.skills),
        matchScore: score,
        availability: match.weekly_hours ? `${match.weekly_hours} hrs/week` : "See project match",
        matches: [],
      };
      const existing = map.get(id);
      if (!existing) {
        entry.matches = [match];
        map.set(id, entry);
      } else {
        existing.matches.push(match);
        if ((score ?? 0) > (existing.matchScore ?? 0)) {
          existing.matchScore = score;
          existing.role = entry.role;
          existing.skills = entry.skills;
        }
      }
    }
    return [...map.values()].sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
  }, [matches]);

  const pipeline = useMemo(
    () =>
      matches.map(match => ({
        id: match.id,
        stage: match.stage,
        role: match.career_path || match.projectTitle,
        lastActivity: match.projectTitle,
        developer: { id: match.developer_id, name: projectPerson(match) },
      })),
    [matches],
  );

  const evaluable = useMemo(() => {
    const rows = [];
    for (const row of details) {
      const accepted = new Set(["accepted", "selected", "hired"]);
      for (const match of row.matches.filter(m => accepted.has(m.status))) {
        const subs = row.submissions.filter(s => s.match_id === match.id);
        const status = subs.some(s => s.status === "submitted") ? "Pending" : subs.length ? "In Progress" : "Pending";
        rows.push({
          id: `${row.project.id}-${match.id}`,
          matchId: match.id,
          developer: { id: match.developer_id, name: projectPerson(match) },
          project: row.project.title,
          projectId: row.project.id,
          status,
          dueDate: row.project.deadline?.slice(0, 10) || "—",
          score: match.total_score,
        });
      }
    }
    return rows;
  }, [details]);

  return {
    projects: projects.data?.items ?? [],
    projectDetails: details,
    matches,
    developers,
    pipeline,
    evaluable,
    loading: !projects.data || loadingDetails,
    error: fetchError || projects.error,
    reload: projects.reload,
  };
}