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
  return { routes, results, opening: total(results.map(e => e.opening)), afterTransfers: total(results.map(e => e.afterTransfers)), closing: total(results.map(e => e.final)), repayment: total(results.map(e => e.repayment)), transferred: total(routes.map(e => e.amount)) };
}
