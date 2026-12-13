import type { Card } from "./model";
import { HISTORY_KEY } from "./monthlyHistory";
export type CardVersion = { month: string; asOf: string | null; source: string; cards: Card[] };
export type PersonalData = { format: "cc-personal-data-v1"; currentMonth: string; versions: CardVersion[] };
export const PERSONAL_KEY = "cc-personal-data-v1";
export const WORKSPACE_KEY = "cc-personal-workspace-v1";
const dateOK = (date: unknown): date is string => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
export function parsePersonalData(value: unknown): PersonalData {
  const data = value as PersonalData;
  if (!data || data.format !== "cc-personal-data-v1" || !Array.isArray(data.versions) || !data.versions.length || data.versions.length > 240) throw new Error("Choose a valid personal card-data file.");
  const months = new Set<string>();
  const versions = data.versions.map(version => {
    if (!version || !/^\d{4}-(0[1-9]|1[0-2])$/.test(version.month) || months.has(version.month) || (version.asOf !== null && (!dateOK(version.asOf) || !version.asOf.startsWith(version.month)))) throw new Error("Snapshot months and dates are invalid or duplicated.");
    months.add(version.month);
    if (typeof version.source !== "string" || version.source.length > 1000 || !Array.isArray(version.cards) || !version.cards.length || version.cards.length > 100) throw new Error("Invalid snapshot source or card list.");
    const names = new Set<string>();
    const cards = version.cards.map(card => {
      if (!card || typeof card.name !== "string" || !card.name.trim() || card.name.length > 100 || names.has(card.name.trim()) || typeof card.provider !== "string" || card.provider.length > 100) throw new Error("Cards need unique names and a provider.");
      names.add(card.name.trim());
      if (!Number.isFinite(card.limit) || card.limit <= 0 || !Number.isFinite(card.balance) || card.balance < 0) throw new Error("Card limits and balances are invalid.");
      const result: Card = { name: card.name.trim(), provider: card.provider, limit: card.limit, balance: card.balance };
      for (const field of ["limit", "balance", "availableReported", "statementBalance", "minimumDue", "scheduledDirectDebitAmount", "previousLimit", "apr", "fee"] as const) {
        const amount = card[field];
        if (amount !== undefined) {
          if (!Number.isFinite(amount) || amount < 0 || amount > 9999999.99 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001) throw new Error("Amounts must be non-negative pounds and pence.");
          result[field] = amount;
        }
      }
      for (const field of ["statement", "dd", "usualPaymentDay"] as const) if (card[field] !== undefined) {
        if (!Number.isInteger(card[field]) || card[field]! < 1 || card[field]! > 31) throw new Error("Invalid monthly day.");
        result[field] = card[field];
      }
      for (const field of ["paymentDueDate", "directDebitDate"] as const) if (card[field] !== undefined) {
        if (!dateOK(card[field]) || !card[field]!.startsWith(version.month)) throw new Error("Exact deadlines must be within the snapshot month.");
        result[field] = card[field];
      }
      for (const field of ["notes", "limitSource"] as const) if (card[field] !== undefined) {
        if (typeof card[field] !== "string" || card[field]!.length > 1000) throw new Error("Invalid card note.");
        result[field] = card[field];
      }
      return result;
    });
    return { month: version.month, asOf: version.asOf, source: version.source, cards };
  }).sort((a,b) => a.month.localeCompare(b.month));
  if (!months.has(data.currentMonth) || data.currentMonth !== versions.at(-1)!.month) throw new Error("Current month must identify the latest snapshot.");
  return { format: "cc-personal-data-v1", currentMonth: data.currentMonth, versions };
}
export function readPersonalData(): PersonalData | null {
  try { return parsePersonalData(JSON.parse(localStorage.getItem(PERSONAL_KEY) || "null")); } catch { return null; }
}
export function readWorkspace(): CardVersion | null {
  try {
    const value = JSON.parse(localStorage.getItem(WORKSPACE_KEY) || "null");
    return parsePersonalData({ format: "cc-personal-data-v1", currentMonth: value.month, versions: [value] }).versions[0];
  } catch { return null; }
}
export function importPersonalData(incoming: PersonalData) {
  const existing = readPersonalData();
  const data = parsePersonalData({ ...incoming, versions: [...(existing?.versions || []).filter(version => !incoming.versions.some(next => next.month === version.month)), ...incoming.versions].sort((a,b) => a.month.localeCompare(b.month)), currentMonth: [incoming.currentMonth, existing?.currentMonth || incoming.currentMonth].sort().at(-1)! });
  const current = data.versions.find(version => version.month === data.currentMonth)!;
  const oldHistory = (() => { try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "null")?.snapshots || []; } catch { return []; } })();
  const history = [...oldHistory.filter((snapshot: { month: string }) => !data.versions.some(version => version.month === snapshot.month)), ...data.versions.map(version => ({ ...version, cards: version.cards.map(({ name, balance }) => ({ name, balance })) }))].sort((a,b) => a.month.localeCompare(b.month));
  const writes = [[PERSONAL_KEY, JSON.stringify(data)], [WORKSPACE_KEY, JSON.stringify(current)], [HISTORY_KEY, JSON.stringify({ format: "cc-monthly-history-v1", snapshots: history })]];
  const backup = writes.map(([key]) => [key, localStorage.getItem(key)]);
  try { for (const [key, value] of writes) localStorage.setItem(key, value); }
  catch (error) { for (const [key, value] of backup) { try { if (value === null) localStorage.removeItem(key!); else localStorage.setItem(key!, value!); } catch { /* Keep any recovery copies already written. */ } } throw error; }
  return { data, current };
}
