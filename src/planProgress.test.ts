import { describe, expect, it } from 'vitest';
import data from './publicDemoData.json';
import { advancePlan, mergeStoredRun, planSignature, readStoredRun, replayPlan, undoPlan, validateRun } from './planProgress';
const cards = data.versions[1].cards;
const signature = planSignature(cards, '2026-12');
const now = '2026-12-14T12:00:00Z';

describe('simulated payment-plan progress', () => {
  it('applies a card-funded step once without reducing total debt', () => {
    const run = { signature, completedAt: [] };
    const next = advancePlan(run, 0, 11, now);
    expect(advancePlan(next, 0, 11, now)).toBe(next);
    expect(advancePlan(run, 2, 11, now)).toBe(run);
    const view = replayPlan(cards, next.completedAt.length);
    expect(view.currentCards.find(c => c.name === 'Capital One A')!.balance).toBe(1125);
    expect(view.currentCards.find(c => c.name === 'Santander B')!.balance).toBe(4735.27);
    expect(view.totalDebt).toBe(20713.14);
    expect(view.remainingDebit).toBe(2713.42);
  });
  it('reduces debt and debit cash only when debit repayments are completed', () => {
    const nine = replayPlan(cards, 9), ten = replayPlan(cards, 10), done = replayPlan(cards, 11);
    expect(nine.totalDebt).toBe(20713.14);
    expect(ten.totalDebt).toBe(19299.96);
    expect(ten.remainingDebit).toBe(1300.24);
    expect(done.totalDebt).toBe(17999.72);
    expect(done.remainingDebit).toBe(0);
    expect(done.finished && done.allWithinTarget).toBe(true);
  });
  it('reconciles all prefixes with no negative balances or extra debt', () => {
    const opening = JSON.stringify(cards);
    for (let i = 0; i <= 11; i++) {
      const view = replayPlan(cards, i);
      expect(view.currentCards.every(c => c.balance >= 0 && c.balance <= c.limit)).toBe(true);
      expect(Math.round((view.totalDebt - view.remainingDebit) * 100)).toBe(1799972);
      expect(view.ledger.every(e => Math.round((e.totalAfter - e.totalBefore) * 100) === Math.round(e.totalDebtChange * 100))).toBe(true);
    }
    expect(JSON.stringify(cards)).toBe(opening);
  });
  it('undoes the last step and restores debit cash', () => {
    const run = { signature, completedAt: Array(11).fill(now) };
    const view = replayPlan(cards, undoPlan(run).completedAt.length);
    expect(view.remainingDebit).toBe(1300.24);
    expect(undoPlan({ signature, completedAt: [] }).completedAt).toEqual([]);
  });
  it('persists separately by month and changed card inputs', () => {
    const other = { signature: planSignature(cards, '2027-01'), completedAt: [now] };
    const run = { signature, completedAt: [now, now] };
    const stored = mergeStoredRun(mergeStoredRun(null, other), run);
    expect(readStoredRun(stored, signature, 11).completedAt).toHaveLength(2);
    expect(readStoredRun(stored, other.signature, 11).completedAt).toHaveLength(1);
    const edited = cards.map((c, i) => i ? c : { ...c, balance: 1100 });
    expect(readStoredRun(stored, planSignature(edited, '2026-12'), 11).completedAt).toHaveLength(0);
  });
  it('rejects corrupt progress and handles empty plans safely', () => {
    expect(readStoredRun('broken', signature, 11).completedAt).toEqual([]);
    expect(validateRun({ signature, completedAt: ['bad date'] }, signature, 11).completedAt).toEqual([]);
    expect(validateRun({ signature, completedAt: Array(12).fill(now) }, signature, 11).completedAt).toEqual([]);
    expect(replayPlan([], 999).totalDebt).toBe(0);
    expect(replayPlan([], 0).finished).toBe(true);
  });
});
