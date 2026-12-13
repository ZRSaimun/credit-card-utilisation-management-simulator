import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Home Screen metadata, offline reload, lazy calculator and PDF export", async ({ page, context }) => {
  page.on("pageerror", error => console.log("Browser error:", error.message));
  page.on("requestfailed", request => console.log("Failed request:", request.url(), request.failure()?.errorText));
  await page.goto("./");
  await expect(page.getByText("Ready for offline use", { exact: true })).toBeVisible({ timeout: 45000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!;
    return (await fetch(link.href)).json();
  });
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("./");
  const caches = await page.evaluate(async () => {
    const keys = await window.caches.keys();
    return (await window.caches.open(keys.find(key => key.startsWith("cc-utilisation-pwa-"))!)).keys().then(requests => requests.map(request => request.url));
  });
  expect(caches.some(url => url.includes("FinancialMathLab"))).toBe(true);
  expect(caches.some(url => url.includes("reportPdf"))).toBe(true);
  expect(caches.every(url => url.startsWith("http://127.0.0.1:4174/credit-card-utilisation-management-simulator/"))).toBe(true);
  expect(caches.some(url => url.endsWith(".map") || url.includes("/api/"))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  console.log("Offline page:", (await page.locator("body").innerText()).slice(0, 1500));
  await expect(page.getByText("Offline · local simulation", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Credit Card Utilisation Management Simulator", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Financial Math Lab", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Interest, payoff and amortisation lab" })).toBeVisible();
  await page.getByLabel("Term in months", { exact: true }).fill("0");
  await expect(page.getByRole("alert")).toContainText("whole term");
  await page.getByRole("button", { name: "Reports", exact: true }).click();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF", exact: true }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe("simulation-report.pdf");
  expect(readFileSync((await file.path())!).subarray(0, 4).toString()).toBe("%PDF");
});
