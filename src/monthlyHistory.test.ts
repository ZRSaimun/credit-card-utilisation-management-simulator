import { expect, it } from "vitest";
import { balanceTotal, compareSnapshots, parseMonthlyHistory, type BalanceSnapshot } from "./monthlyHistory";
const first: BalanceSnapshot = { month: "2026-01", asOf: "2026-01-15", source: "Test fixture", cards: [{ name: "Example A", balance: 12.34 }, { name: "Example B", balance: 56.78 }] };
it("totals in pennies", () => expect(balanceTotal(first)).toBe(69.12));
it("separates matched accounts from newly tracked balances", () => {
  const comparison = compareSnapshots(first, { ...first, cards: [{ name: "Example A", balance: 10.34 }, { name: "Example B", balance: 56.78 }, { name: "New account", balance: 20 }] });
  expect(comparison.change).toBe(18); expect(comparison.matchedChange).toBe(-2); expect(comparison.added).toHaveLength(1);
});
it("rejects duplicate months and invalid dates", () => {
  expect(() => parseMonthlyHistory({ format: "cc-monthly-history-v1", snapshots: [first, first] })).toThrow();
  expect(() => parseMonthlyHistory({ format: "cc-monthly-history-v1", snapshots: [{ ...first, asOf: "2026-02-30" }] })).toThrow();
});
it("rejects negative and fractional-penny balances", () => {
  for (const balance of [-1, 0.001, Infinity]) expect(() => parseMonthlyHistory({ format: "cc-monthly-history-v1", snapshots: [{ ...first, cards: [{ name: "Example", balance }] }] })).toThrow();
});
it("sorts months and preserves source notes", () => expect(parseMonthlyHistory({ format: "cc-monthly-history-v1", snapshots: [{ ...first, month: "2026-02", asOf: "2026-02-02" }, first] })[0]).toEqual(first));
