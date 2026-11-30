#!/usr/bin/env node
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
const base = "http://localhost:3000";
const out = join(process.cwd(), "playwright-report", "zero-slop");
const matched = process.env.E2E_MATCHES_PROJECT || "ed77f358-cd9f-42b9-9a35-704413dbff86";
const { chromium } = await import("playwright");

async function login(page) {
  await page.goto(`${base}/login`);
  await page.getByRole("button", { name: "Company", exact: true }).click();
  await page.locator("#email").fill("sarah@techflow.example.com");
  await page.locator("#password").fill("WeConnect2026!");
  await page.getByRole("button", { name: /Continue as Company/i }).click();
  await page.waitForURL(/\/company\//);
}

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await login(page);

await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(`${base}/company/dashboard`);
await page.waitForTimeout(800);
await page.screenshot({ path: join(out, "dashboard-1440.png"), fullPage: true });

await page.goto(`${base}/company/projects/${matched}/matches`);
await page.getByRole("heading", { name: "Matching overview" }).waitFor({ timeout: 20000 });
await page.screenshot({ path: join(out, "matches-1440.png"), fullPage: true });

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${base}/company/projects/${matched}/matches`);
await page.waitForTimeout(600);
await page.screenshot({ path: join(out, "matches-390.png"), fullPage: true });

await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(`${base}/company/talent`);
await page.waitForTimeout(600);
await page.screenshot({ path: join(out, "talent-1440.png"), fullPage: true });

await page.goto(`${base}/company/hiring`);
await page.waitForTimeout(600);
await page.screenshot({ path: join(out, "hiring-1440.png"), fullPage: true });

await page.goto(`${base}/company/payments`);
await page.waitForTimeout(600);
await page.screenshot({ path: join(out, "payments-1440.png"), fullPage: true });

await page.setViewportSize({ width: 375, height: 812 });
await page.goto(`${base}/company/talent`);
await page.waitForTimeout(600);
await page.screenshot({ path: join(out, "talent-375.png"), fullPage: true });

await browser.close();
console.log("Screenshots saved:", out);