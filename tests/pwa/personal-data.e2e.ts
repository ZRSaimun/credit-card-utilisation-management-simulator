import { expect, test } from "@playwright/test";
test("full data import sets current cards, keeps history and switches months offline", async ({ page, context }) => {
  await page.goto("./");
  await expect(page.getByText("Ready for offline use", { exact: true })).toBeVisible({ timeout: 45000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  page.on("dialog", dialog => dialog.accept());
  const data = { format: "cc-personal-data-v1", currentMonth: "2026-12", versions: [
    { month: "2026-11", asOf: null, source: "Old fixture", cards: [{ name: "Example", provider: "Example", limit: 1000, balance: 100 }] },
    { month: "2026-12", asOf: "2026-12-13", source: "Current fixture", cards: [{ name: "Example", provider: "Example", limit: 900, previousLimit: 1000, balance: 123.45, availableReported: 776.55, paymentDueDate: "2026-12-30", directDebitDate: "2026-12-17", minimumDue: 5, scheduledDirectDebitAmount: 100 }] },
  ] };
  await page.locator('aside[aria-label="Current and previous card data"] input[type="file"]').setInputFiles({ name: "personal.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
  const panel = page.getByRole("complementary", { name: "Current and previous card data" });
  await expect(panel.getByText("Current data: 2026-12", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Full card details", exact: true }).click();
  await expect(panel.getByRole("cell", { name: "2026-12-17", exact: true })).toBeVisible();
  await expect(panel.getByRole("cell", { name: "2026-12-30", exact: true })).toBeVisible();
  await expect(panel.getByRole("cell", { name: "£776.55", exact: true })).toBeVisible();
  await expect(panel.getByText(/Decreased £100\.00/)).toBeVisible();
  await page.getByRole("button", { name: "Monthly History", exact: true }).click();
  await expect(page.locator('section[aria-labelledby="monthly-history-heading"]').getByRole("cell", { name: "£123.45", exact: true })).toBeVisible();
  await page.getByLabel("View card data month", { exact: true }).selectOption("2026-11");
  await expect(panel.getByText("Historical workspace: 2026-11", { exact: true })).toBeVisible();
  await page.getByLabel("View card data month", { exact: true }).selectOption("2026-12");
  await context.setOffline(true);
  await page.reload();
  await expect(panel.getByText("Current data: 2026-12", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("cc-personal-data-v1")!).versions[0].cards[0].balance)).toBe(100);
});
