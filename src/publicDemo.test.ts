// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import { bootstrapPublicDemo, publicDemo } from "./publicDemo";
import { readPersonalData, readWorkspace, WORKSPACE_KEY } from "./personalData";
const sum = (cards: { balance: number }[]) => cards.reduce((total, card) => total + Math.round(card.balance * 100), 0) / 100;
beforeEach(() => localStorage.clear());
it("loads December on a fresh visit without importing a file", () => {
  const current = bootstrapPublicDemo();
  expect(current.month).toBe("2026-12"); expect(current.cards).toHaveLength(11);
  expect(sum(current.cards)).toBe(20713.14);
  expect(readWorkspace()?.month).toBe("2026-12");
});
it("keeps the complete November baseline and its qualification", () => {
  bootstrapPublicDemo();
  const old = readPersonalData()!.versions.find(version => version.month === "2026-11")!;
  expect(sum(old.cards)).toBe(19721); expect(old.cards).toHaveLength(10);
  expect(old.asOf).toBeNull(); expect(old.source).toContain("not verified");
});
it("does not overwrite existing workspace edits on reload", () => {
  const current = bootstrapPublicDemo(); current.cards[0].balance = 99;
  localStorage.setItem(WORKSPACE_KEY, JSON.stringify(current));
  expect(bootstrapPublicDemo().cards[0].balance).toBe(99);
  expect(publicDemo.versions[1].cards[0].balance).toBe(1067);
});
