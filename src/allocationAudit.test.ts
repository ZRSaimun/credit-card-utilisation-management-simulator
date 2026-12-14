import { describe, expect, it } from 'vitest';
import { buildAllocationAudit } from './allocationAudit';
import { initialCards, summary, simulateCycle, feasibility, closingCardBalances } from './model';
import data from './publicDemoData.json';

describe('allocation illustration and accounting', () => {
  const cards = data.versions[1].cards;
  it('reconciles the December opening, movements and repayments', () => {
    const audit = buildAllocationAudit(cards);
    expect(audit.opening).toBe(20713.14);
    expect(audit.afterTransfers).toBe(audit.opening);
    expect(audit.transferred).toBe(1424.42);
    expect(audit.repayment).toBe(2713.42);
    expect(audit.closing).toBe(17999.72);
    expect(audit.results.every(r => r.finalUtil <= 50 && r.final >= 0)).toBe(true);
  });
  it('combines card funding and the exact debit-account payments in order', () => {
    const audit = buildAllocationAudit(cards);
    expect(audit.paymentSteps).toHaveLength(11);
    expect(audit.paymentSteps.find(r => r.from === 'Amex Gold')).toMatchObject({ to: 'Santander B', amount: 869.28, totalDebtChange: 0 });
    const repayments = audit.paymentSteps.filter(r => r.type === 'Debit-account repayment');
    expect(repayments.map(r => [r.from, r.to, r.amount])).toEqual([['Simulated debit account', 'M&S Bank', 1413.18], ['Simulated debit account', 'NatWest', 1300.24]]);
    expect(audit.debitCashRequired).toBe(2713.42);
    expect(repayments[0].sourceAfter).toBe(1300.24);
    expect(audit.debitCashClosing).toBe(0);
    expect(audit.opening + audit.paymentSteps.reduce((sum, r) => sum + r.totalDebtChange, 0)).toBeCloseTo(audit.closing);
  });
  it('shows the funding-side view without reversing debt changes', () => {
    const audit = buildAllocationAudit(cards);
    expect(audit.fundingView.find(r => r.takesNewDebt === 'Amex Gold')).toMatchObject({
      debtReducedOn: 'Santander B', amount: 869.28,
      newDebtBefore: 2430.44, newDebtAfter: 3299.72,
      oldDebtBefore: 4274.38, oldDebtAfter: 3405.10,
    });
    expect(audit.fundingView.reduce((sum, r) => sum + Math.round(r.amount * 100), 0)).toBe(142442);
  });
  it('distinguishes Amex available credit from its room below 50%', () => {
    const capacity = buildAllocationAudit(cards).capacity.find(c => c.name === 'Amex Gold')!;
    expect(capacity.availableCredit).toBe(4169);
    expect(capacity.roomToFifty).toBe(869.28);
    expect(capacity.plannedNewDebt).toBeLessThanOrEqual(capacity.roomToFifty);
  });
  it('shows sequential before/after values and conserves every move to the penny', () => {
    const audit = buildAllocationAudit(cards);
    const balances = new Map<string, number>(cards.map(c => [c.name, c.balance] as [string, number]));
    for (const route of audit.routes) {
      expect(route.sourceBefore).toBeCloseTo(balances.get(route.source)!);
      expect(route.destinationBefore).toBeCloseTo(balances.get(route.destination)!);
      expect(route.sourceBefore + route.destinationBefore).toBeCloseTo(route.sourceAfter + route.destinationAfter);
      expect(route.sourceAfter).toBeLessThan(route.sourceBefore);
      expect(route.destinationAfter).toBeGreaterThan(route.destinationBefore);
      balances.set(route.source, route.sourceAfter);
      balances.set(route.destination, route.destinationAfter);
    }
    expect(audit.routes[0]).toMatchObject({ amount: 58, sourceBefore: 4793.27, sourceAfter: 4735.27, destinationBefore: 1067, destinationAfter: 1125 });
  });
  it('retains the assignment £1,821 requirement', () => {
    expect(buildAllocationAudit(initialCards).repayment).toBe(1821);
  });
  it('does not create debt or spending to fill unused headroom', () => {
    const audit = buildAllocationAudit([{ name: 'Example', provider: 'Demo', limit: 100, balance: 10 }]);
    expect(audit.closing).toBe(10);
    expect(audit.routes).toHaveLength(0);
    expect(audit.repayment).toBe(0);
  });
  it('rounds odd-penny limits down so no final card exceeds 50%', () => {
    const audit = buildAllocationAudit([{ name: 'Odd', provider: 'Demo', limit: 100.01, balance: 80 }]);
    expect(audit.closing).toBe(50);
    expect(audit.repayment).toBe(30);
    expect(audit.results[0].finalUtil).toBeLessThan(50);
  });
  it('handles empty data without NaN utilisation', () => {
    expect(summary([]).util).toBe(0);
    expect(buildAllocationAudit([]).closing).toBe(0);
  });
  it('keeps split repayments and one-time allocations in whole pennies', () => {
    const inputs = [{ name: 'One', provider: 'Demo', limit: 100, balance: 10, dd: 2 }, { name: 'Two', provider: 'Demo', limit: 100, balance: 10, dd: 3 }, { name: 'Empty', provider: 'Demo', limit: 100, balance: 0 }];
    const events = simulateCycle(inputs, { start: '2026-12-01', months: 1, spend: 0, payment: 1, external: .03, fee: 0, startingCash: 1 });
    const sum = (type: string) => Math.round(events.filter(e => e.type === type).reduce((s, e) => s + e.amount, 0) * 100) / 100;
    expect(sum('Direct Debit')).toBe(1);
    expect(sum('Adjustment allocation')).toBe(.03);
    expect(events.at(-1)?.after).toBe(18.97);
    expect(events.every(e => Math.abs(e.amount * 100 - Math.round(e.amount * 100)) < 1e-6)).toBe(true);
  });
  it('reconciles rounded fee events to the feasibility result', () => {
    const events = simulateCycle(initialCards, { start: '2026-12-01', months: 2, spend: 1.23, payment: 0, external: 0, fee: 2.5 });
    const actualFees = events.filter(e => e.type === 'Fee').reduce((s, e) => s + e.amount, 0);
    expect(actualFees).toBe(.06);
    expect(feasibility(initialCards, { spend: 1.23, payment: 0, external: 0, fee: 2.5, months: 2, actualFees }).closing).toBeCloseTo(events.at(-1)!.after);
  });
  it('distinguishes the aggregate 50% ceiling from each card reaching 50%', () => {
    const events = simulateCycle(cards, { start: '2026-12-13', months: 1, spend: 0, payment: 0, external: 2713.42, fee: 0 });
    const closing = closingCardBalances(cards, events);
    expect(summary(closing).balance).toBe(17999.72);
    expect(closing.some(c => c.balance > c.limit / 2)).toBe(true);
  });
});
