import { describe, expect, it } from "vitest";
import { initialCards, simulateCycle, summary } from "./model";
import { fixedPayment, payoffMonths } from "./financialMath";
import { nextDueDate, calendarAlarm } from "./reminderDates";
import { createReportPdf } from "./reportPdf";
import { calculateTransfer } from "./transferPreview";

const options = { start: "2026-01-01", months: 1, spend: 0, payment: 0, external: 0, fee: 0 };

describe("audited regressions", () => {
  it("reserves destination room for the rounded transfer fee", () => {
    const preview = calculateTransfer(1000, 100, 1000, 3);
    expect(preview.amount + preview.feeAmount).toBeLessThanOrEqual(100);
    expect(preview.totalDebtChange).toBe(preview.feeAmount);
    expect(calculateTransfer(20, 100, 50, 0).amount).toBe(20);
  });
  it("keeps card-specific spending on the selected card", () => {
    const events = simulateCycle(initialCards, { ...options, spend: 100, spendByCard: { "Capital One A": 100 } });
    const spending = events.filter(e => e.type === "New spending");
    expect(spending).toHaveLength(1);
    expect(spending[0].destination).toBe("Capital One A");
    expect(spending[0].amount).toBe(100);
  });
  it("does not skip February when starting January 31", () => {
    const events = simulateCycle(initialCards, { ...options, start: "2026-01-31", months: 3 });
    expect(events.filter(e => e.type === "End-of-month").map(e => e.date)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
    expect(events.every(e => e.date >= "2026-01-31")).toBe(true);
  });
  it("does not use income from before the simulation start", () => {
    const events = simulateCycle(initialCards, { ...options, start: "2026-12-12", monthlyCashInflow: 100, incomeDay: 1, payment: 100 });
    expect(events.some(e => e.type === "Cash inflow")).toBe(false);
    expect(events.some(e => e.type === "Direct Debit")).toBe(false);
  });
  it("adds fees to debt and the charged card", () => {
    const events = simulateCycle(initialCards, { ...options, spend: 100, fee: 3 });
    const fee = events.find(e => e.type === "Fee")!;
    expect(fee.after - fee.before).toBeCloseTo(3);
    expect(events.at(-1)!.after).toBeCloseTo(summary(initialCards).balance + 103);
  });
  it("rejects zero and fractional loan terms", () => {
    expect(() => fixedPayment(1000, 24, 0)).toThrow(RangeError);
    expect(() => fixedPayment(1000, 24, 1.5)).toThrow(RangeError);
    expect(payoffMonths(1000, 24, fixedPayment(1000, 24, 12))).toBe(12);
  });
  it("clamps short months and handles leap years", () => {
    expect(nextDueDate(30, new Date("2026-02-01T12:00:00Z")).toISOString().slice(0, 10)).toBe("2026-02-28");
    expect(nextDueDate(30, new Date("2028-02-01T12:00:00Z")).toISOString().slice(0, 10)).toBe("2028-02-29");
    expect(nextDueDate(30, new Date("2026-01-31T12:00:00Z")).toISOString().slice(0, 10)).toBe("2026-02-28");
  });
  it("uses the selected timezone to determine today's date", () => {
    const now = new Date("2026-06-30T23:30:00Z");
    expect(nextDueDate(30, now, "UTC").getUTCMonth()).toBe(5);
    expect(nextDueDate(30, now, "Europe/London").getUTCMonth()).toBe(6);
    expect(calendarAlarm(14)).toContain("TRIGGER:-P14D");
  });
  it("paginates long reports and retains the final line", () => {
    const doc = createReportPdf(Array.from({ length: 200 }, (_, i) => `Ledger row ${i}`).join("\n"));
    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
    expect(doc.output()).toContain("Ledger row 199");
  });
});
