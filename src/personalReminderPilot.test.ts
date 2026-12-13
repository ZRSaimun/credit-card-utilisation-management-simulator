import { expect, it, vi } from "vitest";
import { handlePersonalPilot } from "../supabase/functions/_shared/personalReminderPilot";
const secret = "test-only-long-random-placeholder-secret";
const values: Record<string,string> = { REMINDER_CRON_SECRET: secret, PERSONAL_REMINDER_EMAIL: "person@example.com", RESEND_API_KEY: "test-only-key", RESEND_FROM_EMAIL: "Demo <reminders@example.com>" };
const request = (body: unknown, auth = secret) => new Request("https://example.invalid", { method: "POST", headers: { "x-reminder-secret": auth }, body: JSON.stringify(body) });
const env = (name: string) => values[name];
it("keeps every pilot mode authenticated", async () => {
  const fetcher = vi.fn();
  expect((await handlePersonalPilot(request({ mode: "inspect" }, "wrong"), { env, fetch: fetcher })).status).toBe(401);
  expect(fetcher).not.toHaveBeenCalled();
});
it("reports configuration without revealing secrets or recipient addresses", async () => {
  const fetcher = vi.fn(async () => Response.json({ data: [{ name: "example.com", status: "verified" }] }));
  const response = await handlePersonalPilot(request({ mode: "inspect", expectedRecipient: "person@example.com" }), { env, fetch: fetcher as typeof fetch });
  const text = await response.text();
  expect(JSON.parse(text)).toMatchObject({ recipientMatchesRequested: true, senderDomain: "example.com", domains: [{ name: "example.com", status: "verified" }] });
  expect(text).not.toContain(values.RESEND_API_KEY); expect(text).not.toContain(values.PERSONAL_REMINDER_EMAIL);
});
it("refuses a setup test if the authorised recipient does not match", async () => {
  const fetcher = vi.fn();
  expect((await handlePersonalPilot(request({ mode: "test", expectedRecipient: "someone-else@example.com" }), { env, fetch: fetcher })).status).toBe(400);
  expect(fetcher).not.toHaveBeenCalled();
});
it("uses one stable setup-test key and distinguishes acceptance from delivery", async () => {
  const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("/emails")) {
      expect((init?.headers as Record<string,string>)["Idempotency-Key"]).toBe("card-reminders-setup-test/2026-12-13");
      expect(JSON.parse(String(init?.body)).to).toEqual(["person@example.com"]);
      return Response.json({ id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" });
    }
    return new Response("", { status: 403 });
  });
  const result = await handlePersonalPilot(request({ mode: "test", expectedRecipient: "person@example.com" }), { env, fetch: fetcher as typeof fetch, now: new Date("2026-12-13T08:00:00Z") });
  expect(await result.json()).toMatchObject({ acceptedByProvider: true, deliveryStatus: null, receiptInspectionStatus: 403 });
});
