import { handleDeadlineReminders, londonDay } from "./paymentDeadlines.ts";
type Dependencies = { env: (name: string) => string | undefined; fetch: typeof fetch; now?: Date };
export async function handlePersonalPilot(request: Request, deps: Dependencies) {
  const json = (body: unknown, status = 200) => Response.json(body, { status });
  if (request.method !== "POST") return json({ error: "POST required" }, 405);
  const secret = deps.env("REMINDER_CRON_SECRET");
  if (!secret || secret.length < 32 || request.headers.get("x-reminder-secret") !== secret) return json({ error: "Unauthorised or cron authentication not configured" }, 401);
  let body: Record<string, unknown>;
  try { body = await request.clone().json(); } catch { return json({ error: "JSON body required" }, 400); }
  const recipient = deps.env("PERSONAL_REMINDER_EMAIL"), key = deps.env("RESEND_API_KEY"), sender = deps.env("RESEND_FROM_EMAIL");
  if (body.mode === "inspect") {
    let domains: { name: string; status: string }[] | null = null;
    let domainInspectionStatus = "not_configured";
    if (key) {
      const response = await deps.fetch("https://api.resend.com/domains", { headers: { Authorization: `Bearer ${key}` } });
      domainInspectionStatus = response.ok ? "available" : `http_${response.status}`;
      if (response.ok) {
        const payload = await response.json();
        domains = Array.isArray(payload.data) ? payload.data.map((domain: { name: string; status: string }) => ({ name: domain.name, status: domain.status })) : [];
      }
    }
    return json({ configured: { recipient: Boolean(recipient), resendKey: Boolean(key), sender: Boolean(sender), cronSecret: true }, recipientMatchesRequested: typeof body.expectedRecipient === "string" && recipient?.toLowerCase() === body.expectedRecipient.toLowerCase(), senderDomain: sender?.match(/@([a-zA-Z0-9.-]+)/)?.[1] || null, domainInspectionStatus, domains });
  }
  if (!recipient || !key || !sender) return json({ error: "Personal recipient or email sender is not configured" }, 503);
  if (body.mode === "test") {
    if (typeof body.expectedRecipient !== "string" || recipient.toLowerCase() !== body.expectedRecipient.toLowerCase()) return json({ error: "Configured recipient does not match the authorised test recipient" }, 400);
    const testKey = `card-reminders-setup-test/${londonDay(deps.now)}`;
    const response = await deps.fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": testKey },
      body: JSON.stringify({ from: sender, to: [recipient], subject: "Card Simulator — reminder setup verification", text: "This is the single requested email setup test. Your reminder schedule supports a 14-day review, an urgent previous-day check and a deadline-day check for each recorded statement date. Payment deadlines and Direct Debit collections are separate. Check your latest statement for the actual amount and whether payment or collection is already arranged. No payment has been made or authorised; no bank connection exists." }),
    });
    if (!response.ok) return json({ error: "Email provider rejected setup test", providerStatus: response.status }, 502);
    const accepted = await response.json();
    if (typeof accepted.id !== "string") return json({ error: "Provider acceptance was not confirmed" }, 502);
    // Sending-only keys may not permit inspection. Never call that delivered.
    const receipt = await deps.fetch(`https://api.resend.com/emails/${encodeURIComponent(accepted.id)}`, { headers: { Authorization: `Bearer ${key}` } });
    let deliveryStatus: string | null = null;
    if (receipt.ok) { const info = await receipt.json(); deliveryStatus = typeof info.last_event === "string" ? info.last_event : null; }
    return json({ acceptedByProvider: true, providerMessageId: accepted.id, replayed: response.headers.get("idempotent-replayed") === "true", deliveryStatus, receiptInspectionStatus: receipt.status });
  }
  if (body.mode === "receipt") {
    if (typeof body.messageId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.messageId)) return json({ error: "Valid provider message ID required" }, 400);
    const receipt = await deps.fetch(`https://api.resend.com/emails/${body.messageId}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!receipt.ok) return json({ receiptInspectionStatus: receipt.status }, 502);
    const info = await receipt.json();
    return json({ providerMessageId: body.messageId, deliveryStatus: info.last_event || null });
  }
  return handleDeadlineReminders(request, deps);
}
