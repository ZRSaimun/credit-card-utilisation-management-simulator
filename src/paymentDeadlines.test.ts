import { describe, expect, it, vi } from "vitest";
import { deadlineEmail, deliveryKey, handleDeadlineReminders, londonDay, reminderLead, type Deadline } from "../supabase/functions/_shared/paymentDeadlines";
const deadline: Deadline = { id: "11111111-1111-1111-1111-111111111111", recipient_id: "recipient-test", card_name: "Example card", due_date: "2026-12-15", event_kind: "payment_due", enabled: true, verified: true, user_marked_resolved: false };
const secret = "test-only-not-a-production-secret-12345";
const env = (name: string) => ({ REMINDER_CRON_SECRET: secret, SUPABASE_URL: "https://example.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "test-service-key", RESEND_API_KEY: "test-resend-key", RESEND_FROM_EMAIL: "test@example.com" } as Record<string, string>)[name];
const request = (dryRun: boolean, credential = secret) => new Request("https://example.invalid", { method: "POST", headers: { "x-reminder-secret": credential }, body: JSON.stringify({ dryRun }) });

describe("verified statement deadline reminders", () => {
  it("keeps sourced provider tips separate and expires old research", () => {
    const fresh = deadlineEmail({ ...deadline, card_name: "M&S Bank" }, 1, new Date("2026-12-13"));
    expect(fresh.text).toContain("Optional credit-limit information");
    expect(fresh.text).toContain("hard credit search");
    const old = deadlineEmail({ ...deadline, card_name: "M&S Bank" }, 1, new Date("2027-06-01"));
    expect(old.text).not.toContain("Optional credit-limit information");
    expect(old.text).toContain("Official provider guidance");
  });
  it.each([["2026-12-01", 14], ["2026-12-14", 1], ["2026-12-15", 0], ["2026-12-13", null], ["2026-12-16", null]] as const)("schedules %s with offset %s", (today, lead) => expect(reminderLead(deadline, today)).toBe(lead));
  it("uses calendar days across months and leap years", () => {
    expect(reminderLead({ ...deadline, due_date: "2027-01-01" }, "2026-12-31")).toBe(1);
    expect(reminderLead({ ...deadline, due_date: "2028-03-01" }, "2028-02-29")).toBe(1);
    expect(() => reminderLead({ ...deadline, due_date: "2026-02-30" }, "2026-02-28")).toThrow();
  });
  it("uses London dates across daylight saving boundaries", () => expect(londonDay(new Date("2027-06-01T23:30:00Z"))).toBe("2027-06-02"));
  it("never treats an unverified, disabled or resolved event as due", () => {
    for (const fields of [{ verified: false }, { enabled: false }, { user_marked_resolved: true }]) expect(reminderLead({ ...deadline, ...fields }, "2026-12-15")).toBeNull();
  });
  it("uses distinct idempotency keys for offsets, corrected dates and DD collection", () => {
    expect(new Set([deliveryKey(deadline, 14), deliveryKey(deadline, 1), deliveryKey(deadline, 0), deliveryKey({ ...deadline, due_date: "2026-12-16" }, 0), deliveryKey({ ...deadline, event_kind: "direct_debit" }, 0)]).size).toBe(5);
  });
  it("marks urgent emails without inventing amounts or claiming a payment is unpaid", () => {
    const email = deadlineEmail(deadline, 0);
    expect(email.subject).toContain("URGENT:");
    expect(email.subject).toContain("TODAY");
    expect(email.headers?.Importance).toBe("high");
    expect(email.text).toContain("already been received");
    expect(email.text).toContain("not guaranteed to arrive");
    expect(email.text).not.toMatch(/£\d/);
  });
  it("keeps DD funding separate and warns Amex about duplicate payments", () => {
    const text = deadlineEmail({ ...deadline, card_name: "Amex Gold", event_kind: "direct_debit" }, 1).text;
    expect(text).toContain("Direct Debit collection TOMORROW");
    expect(text).toContain("four working days");
    expect(text).toContain("sufficient cleared funds");
    expect(text).not.toContain("pay the full balance today");
  });
  it("rejects unauthenticated invocations before reading data", async () => {
    const fetcher = vi.fn();
    const response = await handleDeadlineReminders(request(false, "wrong"), { env, fetch: fetcher, now: new Date("2026-12-14T08:00:00Z") });
    expect(response.status).toBe(401); expect(fetcher).not.toHaveBeenCalled();
  });
  it("dry-run matches dates but never sends or logs", async () => {
    const fetcher = vi.fn(async (url: string) => Response.json(url.includes("reminder_recipients") ? [{ id: "recipient-test", email: "recipient@example.com" }] : [deadline]));
    const response = await handleDeadlineReminders(request(true), { env, fetch: fetcher as typeof fetch, now: new Date("2026-12-14T08:00:00Z") });
    expect(await response.json()).toMatchObject({ matched: 1, acceptedByProvider: 0, dryRun: true });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("logs accepted delivery and suppresses another run for that offset", async () => {
    let logged = false;
    const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("reminder_recipients")) return Response.json([{ id: "recipient-test", email: "recipient@example.com" }]);
      if (url.includes("payment_reminder_deadlines")) return Response.json([deadline]);
      if (url === "https://api.resend.com/emails") {
        expect((init?.headers as Record<string, string>)["Idempotency-Key"]).toBe(deliveryKey(deadline, 1));
        expect(JSON.parse(String(init?.body)).to).toEqual(["recipient@example.com"]);
        return Response.json({ id: "provider-test" });
      }
      if (init?.method === "POST") { logged = true; return new Response(null, { status: 201 }); }
      return Response.json(logged ? [{ id: "delivery-test" }] : []);
    });
    const deps = { env, fetch: fetcher as typeof fetch, now: new Date("2026-12-14T08:00:00Z") };
    expect(await (await handleDeadlineReminders(request(false), deps)).json()).toMatchObject({ acceptedByProvider: 1 });
    expect(await (await handleDeadlineReminders(request(false), deps)).json()).toMatchObject({ acceptedByProvider: 0, alreadyLogged: 1 });
    expect(fetcher.mock.calls.filter(([url]) => url === "https://api.resend.com/emails")).toHaveLength(1);
  });
  it("never logs a failed email as accepted", async () => {
    const fetcher = vi.fn(async (url: string) => {
      if (url.includes("reminder_recipients")) return Response.json([{ id: "recipient-test", email: "recipient@example.com" }]);
      if (url.includes("payment_reminder_deadlines")) return Response.json([deadline]);
      if (url.includes("resend.com")) return new Response("Provider failed", { status: 500 });
      return Response.json([]);
    });
    const response = await handleDeadlineReminders(request(false), { env, fetch: fetcher as typeof fetch, now: new Date("2026-12-14T08:00:00Z") });
    expect(response.status).toBe(502);
    expect(fetcher.mock.calls.filter(([url]) => url.includes("on_conflict"))).toHaveLength(0);
  });
});
