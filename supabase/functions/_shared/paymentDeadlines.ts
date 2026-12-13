import { providerGuidance, REVIEWED_ON } from "./providerGuidance.ts";

export type Deadline = {
  id: string; recipient_id: string; card_name: string; due_date: string;
  event_kind: "payment_due" | "direct_debit";
  verified: boolean; enabled: boolean; user_marked_resolved: boolean;
};
export const LEAD_DAYS = [14, 1, 0] as const;
export type LeadDays = typeof LEAD_DAYS[number];

export function londonDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find(part => part.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
function utcDay(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Invalid deadline date");
  const time = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) throw new Error("Invalid deadline date");
  return time;
}
export function reminderLead(deadline: Deadline, today: string): LeadDays | null {
  if (!deadline.enabled || !deadline.verified || deadline.user_marked_resolved) return null;
  const days = (utcDay(deadline.due_date) - utcDay(today)) / 86400000;
  return LEAD_DAYS.includes(days as LeadDays) ? days as LeadDays : null;
}
export function deliveryKey(deadline: Deadline, lead: LeadDays) {
  return `deadline-v1/${deadline.id}/${deadline.due_date}/${deadline.event_kind}/${lead}`;
}
export function deadlineEmail(deadline: Deadline, lead: LeadDays, now = new Date()) {
  const card = deadline.card_name.replace(/[\r\n\x00-\x1f]/g, " ").slice(0, 100);
  const dd = deadline.event_kind === "direct_debit";
  const event = dd ? "Direct Debit collection" : "payment deadline";
  const when = lead === 0 ? "TODAY" : lead === 1 ? "TOMORROW" : "IN 14 DAYS";
  const source = providerGuidance(card);
  const researchAge = (now.getTime() - Date.parse(`${REVIEWED_ON}T00:00:00Z`)) / 86400000;
  const text = [
    `${card}: ${event} ${when} (${deadline.due_date}).`,
    "This reminder uses a date you recorded from your statement or collection notice. Verify the latest statement for the actual amount and date; the app cannot see whether a payment has cleared.",
    dd
      ? "Check the scheduled collection and ensure sufficient cleared funds are in your nominated bank account before collection. If it is today, check its status now. Do not make a duplicate manual payment without checking with the provider."
      : "Check whether the required payment has already been received, or whether a confirmed Direct Debit covers it. If not, check the provider's accepted payment method, cut-off and processing time immediately. A payment initiated today or tomorrow is not guaranteed to arrive by the deadline. Do not wait for this alert to start a slow payment method.",
    /amex|american express/i.test(card)
      ? "Amex warns that additional payments within four working days before a scheduled Direct Debit may result in duplicate payments. Check the collection before making an extra payment.\nhttps://www.americanexpress.com/en-gb/customer-service/payments-and-billings/faq.manual-payment.html"
      : "Manual payments close to a scheduled Direct Debit may not stop or reduce the collection. Check with your provider before paying twice.",
    ...(source ? [`Official provider guidance: ${source.url}`] : []),
    ...(source && researchAge >= 0 && researchAge <= 90 ? [`Optional credit-limit information (reviewed ${REVIEWED_ON}; not a payment instruction): ${source.tip} An increase is not guaranteed and does not reduce debt. Do not spend extra or make repeated applications to chase a higher limit.`] : []),
    /paypal/i.test(card) ? "PayPal Credit: check the payment due date and minimum payment in your current PayPal Credit statement.\nhttps://www.paypal.com/uk/digital-wallet/ways-to-pay/credit-services/faqs" : "",
    "No payment has been made or authorised. No bank connection, credit application or card-to-card payment is created. This reminder is not confirmation that money is owed or overdue. Email priority flags do not guarantee inbox delivery or a phone alert.",
  ].filter(Boolean).join("\n\n");
  return {
    subject: `${lead <= 1 ? "URGENT: " : "Reminder: "}${card} — ${event} ${when} — ${deadline.due_date}`,
    text,
    ...(lead <= 1 ? { headers: { "X-Priority": "1", "Importance": "high" } } : {}),
  };
}

type Dependencies = { env: (name: string) => string | undefined; fetch: typeof fetch; now?: Date };
export async function handleDeadlineReminders(request: Request, deps: Dependencies) {
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
  if (request.method !== "POST") return json({ error: "POST required" }, 405);
  const secret = deps.env("REMINDER_CRON_SECRET");
  if (!secret || secret.length < 32) return json({ error: "Cron authentication is not configured" }, 503);
  if (request.headers.get("x-reminder-secret") !== secret) return json({ error: "Unauthorised" }, 401);
  let dryRun = true;
  try {
    const body = await request.json();
    if (typeof body.dryRun !== "boolean") return json({ error: "Specify dryRun: true or false" }, 400);
    dryRun = body.dryRun;
  } catch { return json({ error: "JSON body required" }, 400); }
  const url = deps.env("SUPABASE_URL"), key = deps.env("SUPABASE_SERVICE_ROLE_KEY");
  const resendKey = deps.env("RESEND_API_KEY"), sender = deps.env("RESEND_FROM_EMAIL");
  if (!url || !key || (!dryRun && (!resendKey || !sender))) return json({ error: "Server configuration incomplete" }, 503);
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const today = londonDay(deps.now);
  const rest = async (path: string, init: RequestInit = {}) => {
    const response = await deps.fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...headers, ...init.headers } });
    if (!response.ok) throw new Error("Reminder database request failed");
    return response;
  };
  try {
    const allRecipients: { id: string; email: string }[] = await (await rest("reminder_recipients?enabled=eq.true&select=id,email")).json();
    const personalRecipient = deps.env("PERSONAL_REMINDER_EMAIL");
    const recipients = personalRecipient ? allRecipients.filter(item => item.email.toLowerCase() === personalRecipient.toLowerCase()) : allRecipients;
    const deadlines: Deadline[] = await (await rest(`payment_reminder_deadlines?enabled=eq.true&verified=eq.true&user_marked_resolved=eq.false&due_date=gte.${today}&select=*`)).json();
    let matched = 0, sent = 0, skipped = 0;
    for (const deadline of deadlines) {
      const recipient = recipients.find(item => item.id === deadline.recipient_id);
      const lead = reminderLead(deadline, today);
      if (!recipient || lead === null) continue;
      matched++;
      if (dryRun) continue;
      const filter = `deadline_id=eq.${encodeURIComponent(deadline.id)}&due_date=eq.${deadline.due_date}&event_kind=eq.${deadline.event_kind}&lead_days=eq.${lead}`;
      const previous = await (await rest(`payment_reminder_deliveries?${filter}&select=id`)).json();
      if (previous.length) { skipped++; continue; }
      const response = await deps.fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json", "Idempotency-Key": deliveryKey(deadline, lead) },
        body: JSON.stringify({ from: sender, to: [recipient.email], ...deadlineEmail(deadline, lead, deps.now) }),
      });
      if (!response.ok) throw new Error("Email provider did not accept reminder");
      const accepted = await response.json();
      if (typeof accepted.id !== "string") throw new Error("Email provider did not confirm acceptance");
      const logged = await deps.fetch(`${url}/rest/v1/payment_reminder_deliveries?on_conflict=deadline_id,due_date,event_kind,lead_days`, {
        method: "POST", headers: { ...headers, Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: JSON.stringify({ deadline_id: deadline.id, due_date: deadline.due_date, event_kind: deadline.event_kind, lead_days: lead, provider_message_id: accepted.id }),
      });
      if (!logged.ok) throw new Error("Reminder was accepted but delivery logging failed; retry with the same idempotency key");
      sent++;
    }
    return json({ today, timezone: "Europe/London", dryRun, matched, acceptedByProvider: sent, alreadyLogged: skipped });
  } catch (error) {
    // Errors here are fixed messages. Never return raw provider bodies or secrets.
    return json({ error: (error as Error).message }, 502);
  }
}
