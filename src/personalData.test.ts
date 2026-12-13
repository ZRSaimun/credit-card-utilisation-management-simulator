// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import { importPersonalData, parsePersonalData, readPersonalData, readWorkspace, WORKSPACE_KEY } from "./personalData";
import { simulateCycle } from "./model";
import { cardReminderDates, calendarAlarm } from "./reminderDates";
const card = { name: "Example", provider: "Example", limit: 1000, balance: 123.45, availableReported: 876.55, paymentDueDate: "2026-12-30", directDebitDate: "2026-12-17", scheduledDirectDebitAmount: 100 };
const bundle = { format: "cc-personal-data-v1", currentMonth: "2026-12", versions: [{ month: "2026-11", asOf: null, source: "Historical baseline", cards: [{ name: "Example", provider: "Example", limit: 1000, balance: 100 }] }, { month: "2026-12", asOf: "2026-12-13", source: "User update", cards: [card] }] };
beforeEach(() => localStorage.clear());
it("loads the latest month while retaining previous full card data", () => {
  importPersonalData(parsePersonalData(bundle));
  expect(readWorkspace()?.cards[0]).toEqual(card);
  expect(readPersonalData()?.versions[0].cards[0].balance).toBe(100);
});
it("keeps saved snapshots unchanged when the working copy changes", () => {
  importPersonalData(parsePersonalData(bundle));
  const workspace = readWorkspace()!; workspace.cards[0].balance = 200;
  localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
  expect(readWorkspace()?.cards[0].balance).toBe(200);
  expect(readPersonalData()?.versions[1].cards[0].balance).toBe(123.45);
});
it("preserves exact payment and DD dates as different fields", () => {
  const result = parsePersonalData(bundle).versions[1].cards[0];
  expect(result.paymentDueDate).toBe("2026-12-30"); expect(result.directDebitDate).toBe("2026-12-17"); expect(result.dd).toBeUndefined();
});
it("rejects invalid month dates and duplicates", () => {
  expect(() => parsePersonalData({ ...bundle, versions: [...bundle.versions, bundle.versions[0]] })).toThrow();
  expect(() => parsePersonalData({ ...bundle, versions: [{ ...bundle.versions[1], cards: [{ ...card, paymentDueDate: "2027-01-30" }] }] })).toThrow();
});
it("does not repeat a one-month DD in the next month", () => {
  const events = simulateCycle([card], { start: "2026-12-01", months: 2, spend: 0, payment: 50, external: 0, fee: 0, startingCash: 1000 });
  expect(events.filter(event => event.type === "Direct Debit").map(event => event.date)).toEqual(["2026-12-17"]);
});
it("shows the distinct recorded deadlines without shifting them into later months", () => {
  const entries = cardReminderDates([card], "Europe/London", new Date("2027-01-01"));
  expect(entries.map(entry => entry.date.toISOString().slice(0, 10))).toEqual(["2026-12-17", "2026-12-30"]);
  expect(entries.map(entry => entry.kind)).toEqual(["DD collection", "Payment deadline"]);
  expect(calendarAlarm(0)).toContain("TRIGGER:-P0D");
});
