import { buildAllocationAudit } from './allocationAudit';
import type { Card } from './model';

export const PLAN_PROGRESS_KEY = 'cc-simulated-plan-progress-v1';
export type PlanRun = { signature: string; completedAt: string[] };
export function planSignature(cards: Card[], context: string) {
  return JSON.stringify({ version: 1, rules: 'card-funded;fee=0;interest=0;sequential', context, cards, steps: buildAllocationAudit(cards).paymentSteps });
}
export function validateRun(value: unknown, signature: string, maxSteps: number): PlanRun {
  const run = value as PlanRun;
  if (!run || run.signature !== signature || !Array.isArray(run.completedAt) || run.completedAt.length > maxSteps ||
    !run.completedAt.every(date => typeof date === 'string' && Number.isFinite(Date.parse(date)))) return { signature, completedAt: [] };
  return { signature, completedAt: [...run.completedAt] };
}
export function advancePlan(run: PlanRun, stepIndex: number, maxSteps: number, now: string): PlanRun {
  if (!Number.isInteger(stepIndex) || stepIndex !== run.completedAt.length || stepIndex >= maxSteps || !Number.isFinite(Date.parse(now))) return run;
  return { ...run, completedAt: [...run.completedAt, now] };
}
export function undoPlan(run: PlanRun): PlanRun {
  return { ...run, completedAt: run.completedAt.slice(0, -1) };
}
export function replayPlan(cards: Card[], count: number) {
  const audit = buildAllocationAudit(cards);
  const completed = Math.min(audit.paymentSteps.length, Math.max(0, Math.trunc(Number.isFinite(count) ? count : 0)));
  const balances = new Map(cards.map(c => [c.name, Math.round(c.balance * 100)]));
  let cash = Math.round(audit.debitCashRequired * 100);
  const ledger = audit.paymentSteps.slice(0, completed).map(step => {
    const pennies = Math.round(step.amount * 100);
    const totalBefore = [...balances.values()].reduce((a, b) => a + b, 0);
    const sourceBefore = step.type === 'Card-funded transfer' ? balances.get(step.from)! : cash;
    const destinationBefore = balances.get(step.to)!;
    if (step.type === 'Card-funded transfer') balances.set(step.from, sourceBefore + pennies);
    else cash -= pennies;
    balances.set(step.to, destinationBefore - pennies);
    const totalAfter = [...balances.values()].reduce((a, b) => a + b, 0);
    return { ...step, sourceBefore: sourceBefore / 100, sourceAfter: (step.type === 'Card-funded transfer' ? balances.get(step.from)! : cash) / 100,
      destinationBefore: destinationBefore / 100, destinationAfter: balances.get(step.to)! / 100, totalBefore: totalBefore / 100, totalAfter: totalAfter / 100 };
  });
  const currentCards = cards.map(card => ({ ...card, balance: balances.get(card.name)! / 100, utilisation: card.limit > 0 ? balances.get(card.name)! / card.limit : 0 }));
  return { audit, completed, ledger, currentCards, totalDebt: [...balances.values()].reduce((a, b) => a + b, 0) / 100,
    remainingDebit: cash / 100, allWithinTarget: currentCards.every(c => c.utilisation <= 50), finished: completed === audit.paymentSteps.length };
}

/** Retain other plans and months; this store is separate from card/history data. */
export function mergeStoredRun(raw: string | null, run: PlanRun) {
  let records: PlanRun[] = [];
  try { const parsed = JSON.parse(raw || '[]'); if (Array.isArray(parsed)) records = parsed.filter(r => r && typeof r.signature === 'string' && Array.isArray(r.completedAt)); } catch { /* Invalid progress is never applied to balances. */ }
  return JSON.stringify([...records.filter(r => r.signature !== run.signature), run].slice(-20));
}
export function readStoredRun(raw: string | null, signature: string, maxSteps: number): PlanRun {
  try { const records = JSON.parse(raw || '[]'); return validateRun(Array.isArray(records) ? records.find(r => r?.signature === signature) : null, signature, maxSteps); }
  catch { return { signature, completedAt: [] }; }
}
