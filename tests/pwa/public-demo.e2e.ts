import { expect, test } from "@playwright/test";
test("public December data loads without import and November remains selectable", async ({ page }) => {
  await page.goto("./");
  const panel = page.getByRole("complementary", { name: "Current and previous card data" });
  await expect(panel.getByText("Current data: 2026-12", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cards", exact: true }).click();
  await expect(page.getByRole("cell", { name: /PayPal Credit/ }).first()).toBeVisible();
  await expect(page.getByRole("cell", { name: "£4,144.33", exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Monthly History", exact: true }).click();
  const history = page.locator('section[aria-labelledby="monthly-history-heading"]');
  await expect(history.getByRole("cell", { name: "£20,713.14", exact: true })).toBeVisible();
  await expect(history.getByRole("cell", { name: "£19,721.00", exact: true })).toBeVisible();
  page.on("dialog", dialog => dialog.accept());
  await page.getByLabel("View card data month").selectOption("2026-11");
  await expect(panel.getByText("Historical workspace: 2026-11", { exact: true })).toBeVisible();
  await page.getByLabel("View card data month").selectOption("2026-12");
  await expect(panel.getByText("Current data: 2026-12", { exact: true })).toBeVisible();
});
