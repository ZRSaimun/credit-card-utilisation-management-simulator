import { describe, expect, it } from "vitest";
import { buildReminderText, providerGuidance } from "../supabase/functions/_shared/providerGuidance";

const now = new Date("2026-12-12T12:00:00Z");
describe("provider reminder guidance", () => {
  it.each(["Capital One A", "Capital One £1,000", "Aqua A", "Aqua £2,700", "Santander B", "NatWest £4,200", "Amex Gold", "M&S Bank £5,400", "Barclays Rewards"])("recognises %s without using limits as product names", name => {
    expect(providerGuidance(name)?.url).toMatch(/^https:\/\//);
  });
  it("includes due date and statement instructions without inventing a payment amount", () => {
    const text = buildReminderText(["NatWest"], "2026-12-28", now);
    expect(text).toContain("2026-12-28");
    expect(text).toContain("actual Direct Debit amount");
    expect(text).toContain("No payment has been made or authorised");
    expect(text).not.toMatch(/£\d/);
    expect(text).toContain("not guaranteed");
  });
  it("deduplicates providers while retaining every card", () => {
    const text = buildReminderText(["Aqua A", "Aqua B"], "2026-12-23", now);
    expect(text.match(/Official source:/g)).toHaveLength(1);
    expect(text).toContain("Aqua A —");
    expect(text).toContain("Aqua B —");
  });
  it("includes the M&S hard-search warning", () => {
    expect(buildReminderText(["M&S Bank"], "2027-01-10", now)).toContain("hard credit search");
  });
  it("withholds expired detailed guidance", () => {
    const text = buildReminderText(["M&S Bank"], "2027-06-10", new Date("2027-06-01"));
    expect(text).toContain("needs a fresh review");
    expect(text).not.toContain("requires at least six statements");
  });
  it("does not infer guidance for unknown cards", () => {
    expect(providerGuidance("Unknown Bank")).toBeUndefined();
    expect(buildReminderText(["Unknown Bank"], "2026-12-23", now)).toContain("no product-specific guidance has been inferred");
  });
});
