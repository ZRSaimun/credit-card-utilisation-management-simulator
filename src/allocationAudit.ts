import type { Card } from './model';

/** Allocation uses integer pennies; 50% ceilings round down to a whole penny. */
export function buildAllocationAudit(cards: Card[]) {
  const entries = cards.map(card => ({ card, opening: Math.round(card.balance * 100), target: Math.floor(Math.round(card.limit * 100) / 2), movedIn: 0, movedOut: 0, repayment: 0 }));
  const routes: Array<{ source: string; destination: string; amount: number; sourceBefore: number; sourceAfter: number; destinationBefore: number; destinationAfter: number; sourceUtilBefore: number; sourceUtilAfter: number; destinationUtilBefore: number; destinationUtilAfter: number }> = [];
  for (const source of entries) {
    for (const destination of entries) {
      const sourceBefore = source.opening + source.movedIn - source.movedOut;
      const destinationBefore = destination.opening + destination.movedIn - destination.movedOut;
      const pennies = Math.min(Math.max(0, sourceBefore - source.target), Math.max(0, destination.target - destinationBefore));
      if (source === destination || pennies <= 0) continue;
      source.movedOut += pennies;
      destination.movedIn += pennies;
      const util = (balance: number, card: Card) => card.limit > 0 ? balance / card.limit : 0;
      routes.push({ source: source.card.name, destination: destination.card.name, amount: pennies / 100,
        sourceBefore: sourceBefore / 100, sourceAfter: (sourceBefore - pennies) / 100,
        destinationBefore: destinationBefore / 100, destinationAfter: (destinationBefore + pennies) / 100,
        sourceUtilBefore: util(sourceBefore, source.card), sourceUtilAfter: util(sourceBefore - pennies, source.card),
        destinationUtilBefore: util(destinationBefore, destination.card), destinationUtilAfter: util(destinationBefore + pennies, destination.card) });
    }
    source.repayment = Math.max(0, source.opening + source.movedIn - source.movedOut - source.target);
  }
  const results = entries.map(e => ({ name: e.card.name, opening: e.opening / 100, target: e.target / 100, movedIn: e.movedIn / 100, movedOut: e.movedOut / 100, repayment: e.repayment / 100,
    afterTransfers: (e.opening + e.movedIn - e.movedOut) / 100,
    final: (e.opening + e.movedIn - e.movedOut - e.repayment) / 100,
    finalUtil: e.card.limit > 0 ? (e.opening + e.movedIn - e.movedOut - e.repayment) / e.card.limit : 0 }));
  const total = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) * 100) / 100;
  const capacity = entries.map(e => ({ name: e.card.name, balance: e.opening / 100, limit: e.card.limit,
    availableCredit: Math.max(0, Math.round(e.card.limit * 100) - e.opening) / 100,
    roomToFifty: Math.max(0, e.target - e.opening) / 100,
    plannedNewDebt: e.movedIn / 100,
  })).filter(e => e.roomToFifty > 0);
  // This reverses the VIEW, not the accounting: the new lender would fund a
  // reduction on the old account only if a suitable facility is actually offered.
  const fundingView = routes.map(r => ({ takesNewDebt: r.destination, debtReducedOn: r.source, amount: r.amount,
    newDebtBefore: r.destinationBefore, newDebtAfter: r.destinationAfter,
    oldDebtBefore: r.sourceBefore, oldDebtAfter: r.sourceAfter }));
  const repayment = total(results.map(e => e.repayment));
  const paymentSteps = fundingView.map((r, index) => ({ step: index + 1, type: 'Card-funded transfer', from: r.takesNewDebt, to: r.debtReducedOn, amount: r.amount,
    sourceBefore: r.newDebtBefore, sourceAfter: r.newDebtAfter, destinationBefore: r.oldDebtBefore, destinationAfter: r.oldDebtAfter, totalDebtChange: 0 }));
  let debitCash = repayment;
  for (const result of results.filter(r => r.repayment > 0)) {
    const cashBefore = debitCash;
    debitCash = total([debitCash, -result.repayment]);
    paymentSteps.push({ step: paymentSteps.length + 1, type: 'Debit-account repayment', from: 'Simulated debit account', to: result.name, amount: result.repayment,
      sourceBefore: cashBefore, sourceAfter: debitCash, destinationBefore: result.afterTransfers, destinationAfter: result.final, totalDebtChange: -result.repayment });
  }
  return { routes, results, capacity, fundingView, paymentSteps, debitCashRequired: repayment, debitCashClosing: debitCash, opening: total(results.map(e => e.opening)), afterTransfers: total(results.map(e => e.afterTransfers)), closing: total(results.map(e => e.final)), repayment, transferred: total(routes.map(e => e.amount)) };
}
