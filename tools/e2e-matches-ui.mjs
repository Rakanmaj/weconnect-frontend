#!/usr/bin/env node
/**
 * Playwright UI checks for company Matches (real API, local dev servers).
 * Usage: WEB_ORIGIN=http://localhost:3000 node tools/e2e-matches-ui.mjs
 * Requires: npx playwright (pulled on first run).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const base = process.env.WEB_ORIGIN || "http://localhost:3000";
const email = process.env.E2E_COMPANY_EMAIL || "sarah@techflow.example.com";
const password = process.env.E2E_PASSWORD || "WeConnect2026!";
const matchedProject = process.env.E2E_MATCHES_PROJECT || "ed77f358-cd9f-42b9-9a35-704413dbff86";
const activeProject = process.env.E2E_ACTIVE_PROJECT || "dc37d6eb-1c4a-4616-ba0c-c4641a1e53c3";
const outDir = process.env.E2E_SCREENSHOT_DIR || join(process.cwd(), "playwright-report", "matches-ui");

const { chromium } = await import("playwright");

const results = [];

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(ok ? "PASS" : "FAIL", name, detail ? `— ${detail}` : "");
}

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
  await page.waitForSelector("nav", { timeout: 15000 });
}

async function shot(page, file) {
  await page.screenshot({ path: join(outDir, file), fullPage: true });
}

async function testMatchesPage(page, projectId, label) {
  const url = `${base}/company/projects/${projectId}/matches`;
  await page.goto(url, { waitUntil: "networkidle" });
  if (page.url().includes("/login")) throw new Error(`Session lost navigating to ${url}`);
  await page.getByRole("heading", { name: "Matching overview" }).waitFor({ timeout: 25000 });
  await page.waitForTimeout(400);

  const overview = await page.getByText("Matching overview").isVisible();
  record(`${label}: overview`, overview);

  const tabCandidates = page.getByRole("tab", { name: /Top candidates/i });
  if (await tabCandidates.isVisible()) {
    await tabCandidates.click();
    const evidence = page.getByRole("button", { name: /Why this rank/i }).first();
    if (await evidence.isVisible()) {
      await evidence.click();
      record(`${label}: evidence expand`, await page.getByText("Strengths").first().isVisible().catch(() => false));
    } else {
      record(`${label}: evidence expand`, false, "no expand control");
    }
  }

  const compareTab = page.getByRole("tab", { name: "Compare" });
  if (await compareTab.isVisible()) {
    await compareTab.click();
    record(`${label}: compare table`, await page.locator("table th", { hasText: "Compare" }).isVisible());
    await shot(page, `${label}-compare-desktop.png`);
  }

  await shot(page, `${label}-desktop.png`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await companyLogin(page);
    record("company login", true);

    await testMatchesPage(page, matchedProject, "matched");

    const rerun = page.getByRole("button", { name: /Rerun matching/i });
    if (await rerun.isVisible()) {
      await rerun.click();
      await page.getByText("Eligible pool").waitFor({ timeout: 60000 });
      const durationVisible = await page.getByText(/Duration/).isVisible();
      record("matched: rerun matching", durationVisible);
      await shot(page, "matched-after-rerun.png");
    } else {
      record("matched: rerun button visible", false);
    }

    await testMatchesPage(page, activeProject, "active-legacy");
    const locked = await page.getByText(/Matching is locked/i).isVisible();
    record("active: rematch locked copy", locked);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${base}/company/projects/${matchedProject}/matches`);
    await page.getByRole("heading", { name: "Matching overview" }).waitFor();
    await page.getByRole("tab", { name: "Compare" }).click();
    await shot(page, "matched-compare-mobile.png");
    const mobileCompare = await page.locator("table").first().isVisible().catch(() => false);
    const carousel = await page.getByText(/Swipe between candidates/).isVisible().catch(() => false);
    record("mobile compare layout", mobileCompare || carousel);
  } catch (err) {
    record("uncaught", false, err.message);
    await shot(page, "error-state.png").catch(() => {});
  } finally {
    await browser.close();
  }

  const failed = results.filter(r => !r.ok);
  await writeFile(join(outDir, "results.json"), JSON.stringify(results, null, 2));
  console.log("screenshots:", outDir);
  if (failed.length) {
    process.exitCode = 1;
    console.error(failed.length, "failure(s)");
  } else {
    console.log("All", results.length, "checks passed");
  }
}

main();