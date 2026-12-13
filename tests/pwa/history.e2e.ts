import { expect, test } from "@playwright/test";
test("monthly import stays local, retains pennies and survives offline reload", async ({ page, context }) => {
  await page.goto("./");
  await expect(page.getByText("Ready for offline use", { exact: true })).toBeVisible({ timeout: 45000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.getByRole("button", { name: "Monthly History", exact: true }).click();
  const snapshots = [
    { month: "2026-01", asOf: null, source: "Example baseline, date unknown", cards: [{ name: "Example card", balance: 10.25 }] },
    { month: "2026-02", asOf: "2026-02-02", source: "Example update", cards: [{ name: "Example card", balance: 12.25 }, { name: "New account", balance: 11.20 }] },
  ];
  await page.locator('#monthly-history-heading').evaluate(element => element.scrollIntoView());
  await page.locator('section[aria-labelledby="monthly-history-heading"] input[type="file"]').setInputFiles({ name: "history.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ format: "cc-monthly-history-v1", snapshots })) });
  await expect(page.getByText("Monthly history imported. Card Management and cloud records were not changed.")).toBeVisible();
  await expect(page.getByRole("cell", { name: "£23.45", exact: true })).toBeVisible();
  await expect(page.getByRole("row", { name: /January 2026/ }).getByRole("cell", { name: "Not specified", exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Monthly History", exact: true }).click();
  await expect(page.getByRole("cell", { name: "£23.45", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "+£13.20", exact: true })).toBeVisible();
});
