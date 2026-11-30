#!/usr/bin/env node
/**
 * B6 extended Playwright: overview → evidence → compare → match run metadata.
 * Requires company login and existing matched project UUID.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const base = process.env.WEB_ORIGIN || "http://localhost:3000";
const email = process.env.E2E_COMPANY_EMAIL || "sarah@techflow.example.com";
const password = process.env.E2E_PASSWORD || "WeConnect2026!";
const projectId = process.env.E2E_MATCHES_PROJECT || "ed77f358-cd9f-42b9-9a35-704413dbff86";
const outDir = join(process.cwd(), "playwright-report", "b6-e2e");

const { chromium } = await import("playwright");
const results = [];

function record(name, ok, detail = "") {
  results.push({ name, ok, detail, pass: ok });
  console.log(ok ? "PASS" : "FAIL", name, detail ? `— ${detail}` : "");
}

async function login(page) {
  await page.goto(`${base}/login`);
  await page.getByRole("button", { name: "Company", exact: true }).click();
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: /Continue as Company/i }).click();
  await page.waitForURL(/\/company\//, { timeout: 20000 });
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await login(page);
    record("company login", true);

    await page.goto(`${base}/company/projects/${projectId}/matches`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "Matching overview" }).waitFor({ timeout: 25000 });
    record("open matches", true);

    const eligible = await page.getByText(/Eligible pool/).isVisible().catch(() => false);
    record("match run metadata (eligible pool)", eligible);

    const strategy =
      (await page.getByText("Strategy", { exact: true }).isVisible().catch(() => false)) ||
      (await page.getByText(/live_ai|fallback|algorithm|mock/i).first().isVisible().catch(() => false));
    record("execution strategy visible", strategy);

    await page.getByRole("tab", { name: /Top candidates/i }).click();
    const evidenceBtn = page.getByRole("button", { name: /Why this rank/i }).first();
    if (await evidenceBtn.isVisible()) {
      await evidenceBtn.click();
      record("expand evidence", await page.getByText("Strengths").first().isVisible().catch(() => false));
    }

    await page.getByRole("tab", { name: "Compare" }).click();
    record("compare tab", await page.getByText(/Swipe between candidates|Compare/).first().isVisible().catch(() => false));

    const invite = page.getByRole("button", { name: /Invite/i }).first();
  if (await invite.isVisible()) {
      record("invite CTA present", true);
    } else {
      record("invite CTA present", false, "No invite button (may be locked state)");
    }

    await page.screenshot({ path: join(outDir, "b6-matches.png"), fullPage: true });
  } catch (err) {
    record("uncaught", false, err.message);
  } finally {
    await browser.close();
  }

  await writeFile(join(outDir, "results.json"), JSON.stringify(results, null, 2));
  const failed = results.filter(r => !r.ok);
  if (failed.length) process.exitCode = 1;
}

main();