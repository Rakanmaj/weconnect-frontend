#!/usr/bin/env node
/**
 * API smoke for Matches UI data (real DB). Run with backend on :4000.
 * Usage: node tools/verify-matches-ui.mjs
 */
const api = process.env.API_BASE || "http://127.0.0.1:4000";
const origin = process.env.WEB_ORIGIN || "http://localhost:3000";
const email = process.env.E2E_COMPANY_EMAIL || "sarah@techflow.example.com";
const password = process.env.E2E_PASSWORD || "WeConnect2026!";

async function login() {
  const res = await fetch(`${api}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ email, password, role: "company" }),
  });
  if (!res.ok) throw new Error(`Login failed: ${res.status}`);
  const cookies = res.headers.getSetCookie?.() || [];
  return cookies.map(line => line.split(";")[0]).join("; ");
}

async function main() {
  const cookie = await login();
  const list = await fetch(`${api}/api/company/projects`, { headers: { Cookie: cookie, Origin: origin } }).then(r => r.json());
  const project = list.items?.find(p => ["ready", "matched", "active"].includes(p.status)) || list.items?.[0];
  if (!project) throw new Error("No company project found");
  const detail = await fetch(`${api}/api/company/projects/${project.id}`, { headers: { Cookie: cookie, Origin: origin } }).then(r => r.json());
  console.log("project", project.id, project.status);
  console.log("lastMatchRun", detail.lastMatchRun ? {
    executionStatus: detail.lastMatchRun.executionStatus,
    aiSucceeded: detail.lastMatchRun.aiSucceeded,
    poolEligible: detail.lastMatchRun.poolEligible,
  } : null);
  const match = detail.matches?.[0];
  console.log("match evidence keys", match ? Object.keys(match.candidate_evidence?.matching || {}) : []);
  if (!detail.lastMatchRun && detail.matches?.length) {
    console.warn("WARN: matches without lastMatchRun — run matching once");
  }
  console.log("OK", detail.matches?.length ?? 0, "matches");
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});