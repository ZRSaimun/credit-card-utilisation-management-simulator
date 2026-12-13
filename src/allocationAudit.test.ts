import { describe, expect, it } from 'vitest';
import { buildAllocationAudit } from './allocationAudit';
import { initialCards, summary } from './model';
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
});
