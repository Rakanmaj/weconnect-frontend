#!/usr/bin/env node
/**
 * In-depth visual QA for company Matches (browser inspection + API cross-check).
 * Usage: node tools/visual-qa-matches.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const base = process.env.WEB_ORIGIN || "http://localhost:3000";
const api = process.env.API_BASE || "http://127.0.0.1:4000";
const email = process.env.E2E_COMPANY_EMAIL || "sarah@techflow.example.com";
const password = process.env.E2E_PASSWORD || "WeConnect2026!";
const matchedId = process.env.E2E_MATCHES_PROJECT || "ed77f358-cd9f-42b9-9a35-704413dbff86";
const activeId = process.env.E2E_ACTIVE_PROJECT || "dc37d6eb-1c4a-4616-ba0c-c4641a1e53c3";
const outDir = join(process.cwd(), "playwright-report", "matches-visual-qa");

const viewports = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1280", width: 1280, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
];

const { chromium } = await import("playwright");

const report = {
  inspectedAt: new Date().toISOString(),
  urls: [],
  viewports: [],
  consoleErrors: [],
  failedRequests: [],
  apiCrossChecks: [],
  interactions: [],
  layoutChecks: [],
  fixesApplied: [
    "MetricMotion disabled on Matches via data-count-up-ignore",
    "Legacy pool 0 displayed as em dash; legacy audit note",
    "Legacy breakdown rows on candidate cards",
    "Compare sticky label column + mobile scroll hint",
    "Rounded scores consistent between cards and compare",
  ],
};

async function companyLogin(page) {
  await page.goto(`${base}/login?next=/company/projects`);
  await page.getByRole("button", { name: "Company", exact: true }).click();
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await Promise.all([
    page.waitForResponse(r => r.url().includes("/api/auth/login") && r.status() === 200),
    page.getByRole("button", { name: /Continue as Company/i }).click(),
  ]);
  await page.waitForURL(/\/company\//, { timeout: 20000 });
}

async function captureViewport(page, projectId, slug, vp) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  const url = `${base}/company/projects/${projectId}/matches`;
  report.urls.push(url);
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Matching overview" }).waitFor({ timeout: 25000 });

  const overflowX = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > doc.clientWidth + 2;
  });
  report.layoutChecks.push({
    viewport: vp.name,
    projectId,
    horizontalOverflow: overflowX,
  });

  await page.screenshot({ path: join(outDir, `${slug}-${vp.name}-overview.png`), fullPage: true });

  await page.getByRole("tab", { name: "Compare" }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(outDir, `${slug}-${vp.name}-compare.png`), fullPage: true });
  await page.getByRole("tab", { name: /Top candidates/i }).click();
}

async function inspectMatchedProject(page, context) {
  const projectId = matchedId;
  const matchesUrl = `${base}/company/projects/${projectId}/matches`;

  for (const vp of viewports) {
    await captureViewport(page, projectId, "matched", vp);
    report.viewports.push(vp.name);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(matchesUrl, { waitUntil: "networkidle" });

  const apiData = await page.evaluate(async id => {
    const r = await fetch(`/api/company/projects/${id}`, { credentials: "same-origin" });
    return r.json();
  }, projectId);

  const top = [...(apiData.matches || [])].filter(m => m.rank).sort((a, b) => a.rank - b.rank)[0];
  const firstArticle = page.locator("article").first();
  const uiRank = await firstArticle.locator("span.text-caption.font-semibold").first().textContent();
  const uiFitText = await firstArticle.getByText(/Overall fit:/).textContent();
  const expectedRank = `#${top?.rank}`;
  const expectedFit = top ? Math.round(Number(top.total_score)) : null;
  const fitMatch = uiFitText?.includes(String(expectedFit));
  report.apiCrossChecks.push({
    projectId,
    apiRank: top?.rank,
    apiTotalScore: top?.total_score,
    uiRank: uiRank?.trim(),
    uiFitText: uiFitText?.trim(),
    rankOk: uiRank?.trim() === expectedRank,
    scoreOk: fitMatch,
    lastMatchRun: apiData.lastMatchRun?.executionStatus ?? null,
    overviewLabel: await page.getByRole("heading", { name: "Matching overview" }).isVisible(),
  });

  const evidenceBtn = page.getByRole("button", { name: /Why this rank/i }).first();
  await evidenceBtn.click();
  report.interactions.push({ action: "expand evidence", ok: await page.getByText("Gaps").first().isVisible() });
  await page.screenshot({ path: join(outDir, "matched-evidence-expanded.png"), fullPage: true });
  await evidenceBtn.click();
  report.interactions.push({ action: "collapse evidence", ok: !(await page.getByText("Unknown information").isVisible().catch(() => false)) });

  await page.getByRole("tab", { name: "Compare" }).click();
  report.interactions.push({ action: "switch to Compare", ok: await page.locator("table").isVisible() });
  const colCount = await page.locator("table thead th").count();
  report.interactions.push({ action: "compare columns", detail: `${colCount} headers (expect 4 for 3 candidates)` });

  const cookie = (await context.cookies()).map(c => `${c.name}=${c.value}`).join("; ");
  const rerunResPromise = page.waitForResponse(
    r => r.url().includes(`/match`) && r.request().method() === "POST",
    { timeout: 90000 },
  );
  await page.getByRole("tab", { name: /Top candidates/i }).click();
  await page.getByRole("button", { name: /Rerun matching/i }).click();
  const rerunRes = await rerunResPromise;
  const rerunBody = await rerunRes.json();
  report.interactions.push({
    action: "rerun matching",
    status: rerunRes.status(),
    executionStatus: rerunBody.lastMatchRun?.executionStatus,
    durationMs: rerunBody.lastMatchRun?.durationMs,
  });
  await page.screenshot({ path: join(outDir, "matched-after-rerun-1440.png"), fullPage: true });

  await page.goto(`${base}/company/projects`, { waitUntil: "networkidle" });
  await page.goto(matchesUrl, { waitUntil: "networkidle" });
  const rankAfterNav = await page.locator("article").first().locator("span.text-caption.font-semibold").first().textContent();
  report.interactions.push({ action: "nav away and back", uiRank: rankAfterNav?.trim() });

  await page.reload({ waitUntil: "networkidle" });
  const rankAfterReload = await page.locator("article").first().locator("span.text-caption.font-semibold").first().textContent();
  report.interactions.push({ action: "page refresh", uiRank: rankAfterReload?.trim() });

  return cookie;
}

async function inspectActiveProject(page) {
  const projectId = activeId;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/company/projects/${projectId}/matches`, { waitUntil: "networkidle" });
  report.urls.push(`${base}/company/projects/${projectId}/matches`);

  const hasLocked = await page.getByText(/Matching is locked/i).isVisible();
  const hasLegacyNote = await page.getByText(/No run audit row|legacy snapshot/i).first().isVisible().catch(() => false);
  const badge = await page.locator("section").filter({ hasText: "Matching overview" }).getByRole("status").count();
  const badgeText = await page.locator("section").filter({ hasText: "Matching overview" }).locator("[class*='badge']").first().textContent().catch(() => "");

  report.apiCrossChecks.push({
    projectId,
    rematchLockedCopy: hasLocked,
    legacyOverviewNote: hasLegacyNote,
    executionBadge: badgeText?.trim(),
  });
  await page.screenshot({ path: join(outDir, "active-legacy-1440.png"), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: join(outDir, "active-legacy-mobile-390.png"), fullPage: true });
}

async function inspectEmptyState(page) {
  const list = await page.evaluate(async () => {
    const r = await fetch("/api/company/projects", { credentials: "same-origin" });
    const j = await r.json();
    return j.items || [];
  });
  const draft = list.find(p => p.status === "draft");
  if (!draft) {
    report.interactions.push({ action: "empty matches state", detail: "no draft project in list — skipped" });
    return;
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/company/projects/${draft.id}/matches`, { waitUntil: "networkidle" });
  const msg = await page.getByText(/No ranked matches|Publish this draft/i).first().textContent().catch(() => "");
  report.interactions.push({ action: "draft/empty state", projectId: draft.id, message: msg?.trim() });
  await page.screenshot({ path: join(outDir, "empty-or-draft-matches.png"), fullPage: true });
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  page.on("console", msg => {
    if (msg.type() === "error") report.consoleErrors.push(msg.text());
  });
  page.on("requestfailed", req => {
    report.failedRequests.push({ url: req.url(), failure: req.failure()?.errorText });
  });
  page.on("response", res => {
    if (res.status() >= 400 && res.url().includes("/api/")) {
      report.failedRequests.push({ url: res.url(), status: res.status() });
    }
  });

  try {
    await companyLogin(page);
    await inspectMatchedProject(page, context);
    await inspectActiveProject(page);
    await inspectEmptyState(page);
  } finally {
    await browser.close();
  }

  await writeFile(join(outDir, "visual-qa-report.json"), JSON.stringify(report, null, 2));
  console.log("Visual QA report:", join(outDir, "visual-qa-report.json"));
  console.log("Screenshots:", outDir);
  console.log("Console errors:", report.consoleErrors.length);
  console.log("Failed API requests:", report.failedRequests.filter(r => r.status || r.failure).length);
  console.log("API cross-checks:", JSON.stringify(report.apiCrossChecks, null, 2));
  console.log("Layout overflow:", report.layoutChecks);
}

main();