export type BalanceSnapshot = {
  month: string;
  asOf: string | null;
  source: string;
  cards: { name: string; balance: number }[];
};
export const HISTORY_KEY = "credit-card-monthly-history-v1";
export function balanceTotal(snapshot: BalanceSnapshot) {
  return snapshot.cards.reduce((sum, card) => sum + Math.round(card.balance * 100), 0) / 100;
}
export function compareSnapshots(previous: BalanceSnapshot, current: BalanceSnapshot) {
  const old = new Map(previous.cards.map(card => [card.name, Math.round(card.balance * 100)]));
  const next = new Map(current.cards.map(card => [card.name, Math.round(card.balance * 100)]));
  const added = current.cards.filter(card => !old.has(card.name));
  const removed = previous.cards.filter(card => !next.has(card.name));
  const matchedChange = [...next].reduce((sum, [name, balance]) => sum + (old.has(name) ? balance - old.get(name)! : 0), 0) / 100;
  return { change: Math.round((balanceTotal(current) - balanceTotal(previous)) * 100) / 100, matchedChange, added, removed };
}
export function parseMonthlyHistory(value: unknown): BalanceSnapshot[] {
  const data = value as { format?: string; snapshots?: BalanceSnapshot[] };
  if (!data || data.format !== "cc-monthly-history-v1" || !Array.isArray(data.snapshots) || data.snapshots.length > 240) throw new Error("Choose a valid monthly-history JSON file (maximum 240 snapshots).");
  const months = new Set<string>();
  return data.snapshots.map(snapshot => {
    if (!snapshot || !/^\d{4}-(0[1-9]|1[0-2])$/.test(snapshot.month) || months.has(snapshot.month)) throw new Error("Each snapshot needs a unique YYYY-MM month.");
    months.add(snapshot.month);
    if (snapshot.asOf !== null && (typeof snapshot.asOf !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(snapshot.asOf) || !Number.isFinite(Date.parse(snapshot.asOf)) || new Date(snapshot.asOf).toISOString().slice(0, 10) !== snapshot.asOf || !snapshot.asOf.startsWith(snapshot.month))) throw new Error("The snapshot date must be a valid date within its month, or null when unknown.");
    if (typeof snapshot.source !== "string" || snapshot.source.length > 500 || !Array.isArray(snapshot.cards) || snapshot.cards.length > 100 || !snapshot.cards.length) throw new Error("Each snapshot needs a source note and 1–100 cards.");
    const names = new Set<string>();
    const cards = snapshot.cards.map(card => {
      if (!card || typeof card.name !== "string" || !card.name.trim() || card.name.length > 100 || names.has(card.name.trim()) || !Number.isFinite(card.balance) || card.balance < 0 || card.balance > 9999999.99 || Math.abs(card.balance * 100 - Math.round(card.balance * 100)) > 0.000001) throw new Error("Card names must be unique, with non-negative balances in pounds and pence.");
      names.add(card.name.trim());
      return { name: card.name.trim(), balance: card.balance };
    });
    return { month: snapshot.month, asOf: snapshot.asOf, source: snapshot.source, cards };
  }).sort((a, b) => a.month.localeCompare(b.month));
}
