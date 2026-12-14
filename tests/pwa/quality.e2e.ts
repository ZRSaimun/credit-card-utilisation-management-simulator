import { expect, test } from '@playwright/test';

test('allocation explains debt direction and reconciles December on mobile', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('./#allocation');
  await expect(page.getByRole('heading', { name: 'Illustration: move debt, then model repayment' })).toBeVisible();
  const plan = page.getByRole('region', { name: 'Complete simulated payment plan', exact: true });
  await expect(plan.getByRole('row').filter({ hasText: 'Amex Gold' })).toContainText('£869.28');
  const debitRows = plan.getByRole('row').filter({ hasText: 'Simulated debit account' });
  await expect(debitRows).toHaveCount(2);
  await expect(debitRows.first()).toContainText('£1,413.18');
  await expect(debitRows.last()).toContainText('£1,300.24');
  expect(await page.locator('body').innerText()).not.toMatch(/[\u0980-\u09ff]/);
  const funding = page.getByRole('region', { name: 'Hypothetical funding direction', exact: true });
  await expect(funding.getByRole('row').filter({ hasText: 'Amex Gold' })).toContainText('Santander B');
  await expect(funding.getByRole('row').filter({ hasText: 'Amex Gold' })).toContainText('£869.28');
  const room = page.getByRole('region', { name: 'Room below fifty percent', exact: true });
  await expect(room.getByRole('row').filter({ hasText: 'Amex Gold' })).toContainText('£4,169.00');
  await expect(room.getByRole('row').filter({ hasText: 'Amex Gold' })).toContainText('£869.28');
  const first = page.getByRole('article', { name: 'Debt move 1', exact: true });
  await expect(first).toContainText('Debt decreases on');
  await expect(first).toContainText('£4,793.27 → £4,735.27');
  await expect(first).toContainText('£1,067.00 → £1,125.00');
  await expect(page.getByText('£20,713.14 − £2,713.42 = £17,999.72', { exact: true })).toBeVisible();
  await expect(page.getByText('TAKE FROM', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const name of ['Dashboard', 'Monthly History', 'Cards', 'Monthly Cycle', 'Calendar', 'Reminders', 'Scenarios', 'Financial Math Lab', 'Reports', 'Cloud Sync']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.locator('main, .app')).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(/[\u0980-\u09ff]/);
  }
  expect(errors).toEqual([]);
});

test('calendar separates confirmed deadlines and DD collections', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await expect(page.getByRole('columnheader', { name: 'Payment deadline', exact: true })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'DD collection', exact: true })).toBeVisible();
  const row = page.getByRole('row').filter({ hasText: 'Amex Gold' }).first();
  await expect(row).toContainText('2026-12-30');
  await expect(row).toContainText('2026-12-17');
  await expect(page.getByText('Funding required before collection; check latest statement').first()).toBeVisible();
});
