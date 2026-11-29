const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };

function londonDate(offsetDays: number) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date;
}
function iso(date: Date) { return date.toISOString().slice(0, 10); }
function dateForDay(day: number, base: Date) {
  const lastDay = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), Math.min(day, lastDay), 12));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!url || !serviceKey || !resendKey) throw new Error("Missing Supabase or Resend secrets");
    const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
    const recipients = await fetch(`${url}/rest/v1/reminder_recipients?enabled=eq.true&select=id,email`, { headers }).then(r => r.json());
    const cards = await fetch(`${url}/rest/v1/reminder_cards?enabled=eq.true&select=recipient_id,card_name,due_day`, { headers }).then(r => r.json());
    const dueBase = londonDate(14);
    const dueDate = iso(dueBase);
    const grouped = new Map<string, any[]>();
    for (const card of cards) {
      if (iso(dateForDay(card.due_day, dueBase)) === dueDate) grouped.set(card.recipient_id, [...(grouped.get(card.recipient_id) || []), card]);
    }
    const sent: unknown[] = [];
    for (const recipient of recipients) {
      const matching = grouped.get(recipient.id) || [];
      if (!matching.length) continue;
      const previous = await fetch(`${url}/rest/v1/dd_reminder_log?recipient_id=eq.${recipient.id}&due_date=eq.${dueDate}&select=id`, { headers }).then(r => r.json());
      if (previous.length) continue;
      const names = matching.map(card => card.card_name);
      const list = names.map(name => `• ${name} — due ${dueDate}`).join("\n");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: Deno.env.get("RESEND_FROM_EMAIL") || "Credit Card Simulator <onboarding@resend.dev>",
          to: [recipient.email], subject: "Credit-card Direct Debit reminder",
          text: `Review your upcoming Direct Debits:\n\n${list}\n\nCheck each latest statement for the actual Direct Debit amount. No payment has been made or authorised.`,
        }),
      });
      if (!response.ok) throw new Error(await response.text());
      await fetch(`${url}/rest/v1/dd_reminder_log`, { method: "POST", headers: { ...headers, Prefer: "return=minimal" }, body: JSON.stringify({ recipient_id: recipient.id, reminder_date: iso(londonDate(0)), due_date: dueDate, card_names: names }) });
      sent.push({ email: recipient.email, cards: names, dueDate });
    }
    return new Response(JSON.stringify({ sent: sent.length, dueDate, results: sent }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: String((error as Error).message || error) }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});

