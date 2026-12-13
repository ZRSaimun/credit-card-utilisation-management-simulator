import { useMemo, useState } from "react";
import type { Card } from "../model";
import { cardReminderDates, calendarAlarm } from "../reminderDates";
import { offerExport } from "../fileExport";

type ReminderSettings = {
  leadDays: number;
  timezone: string;
  enabled: Record<string, boolean>;
};

const STORAGE_KEY = "credit-card-simulator-reminder-settings-v1";

function readSettings(cards: Card[]): ReminderSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (stored && Number.isFinite(stored.leadDays)) {
      return {
        leadDays: Math.min(31, Math.max(1, Math.trunc(Number(stored.leadDays)))),
        timezone: stored.timezone === "UTC" ? "UTC" : "Europe/London",
        enabled: Object.fromEntries(cards.map(card => [card.name, stored.enabled?.[card.name] !== false])),
      };
    }
  } catch { /* use defaults */ }
  return { leadDays: 14, timezone: "Europe/London", enabled: Object.fromEntries(cards.map(card => [card.name, true])) };
}

function dateLabel(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function downloadICS(cards: Card[], enabled: Record<string, boolean>, leadDays: number, timezone: string) {
  const now = new Date();
  const escape = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const events = cardReminderDates(cards, timezone, now).filter(({ card }) => enabled[card.name] !== false).map(({ card, date, kind }) => {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    const d = String(date.getUTCDate()).padStart(2, "0");
    return [
      "BEGIN:VEVENT",
      `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
      `UID:${card.name.replace(/[^a-z0-9]/gi, "-")}-${kind.replace(/[^a-z0-9]/gi, "-")}-${y}${m}${d}@credit-card-simulator`,
      `DTSTART;VALUE=DATE:${y}${m}${d}`,
      `SUMMARY:${escape(`${card.name}: ${kind}`)}`,
      `DESCRIPTION:${escape(`Check the latest ${card.name} statement for the actual amount and payment or DD collection status. Avoid duplicate payments. No payment is authorised.`)}`,
      ...[...new Set([leadDays, 1, 0])].flatMap(calendarAlarm),
      "END:VEVENT",
    ].join("\r\n");
  });
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Credit Card Simulator//EN", ...events, "END:VCALENDAR"].join("\r\n");
  offerExport(body, "credit-card-direct-debit-reminders.ics", "text/calendar;charset=utf-8");
}

export default function ReminderCenter({ cards }: { cards: Card[] }) {
  const [settings, setSettings] = useState<ReminderSettings>(() => readSettings(cards));
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("credit-card-simulator-reminder-history-v1") || "[]"); } catch { return []; } });
  const schedule = useMemo(() => cardReminderDates(cards, settings.timezone).filter(({ card }) => settings.enabled[card.name] !== false), [cards, settings.enabled, settings.timezone]);
  const save = (next: ReminderSettings) => { setSettings(next); localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setMessage("Reminder settings saved on this device."); };
  const preview = () => {
    const first = schedule.find(item => item.date.toISOString().slice(0, 10) >= new Date().toLocaleDateString("en-CA", { timeZone: settings.timezone }));
    if (!first) { setMessage("No upcoming recorded payment or collection date. Update the next statement date; no future deadline is guessed."); return; }
    const text = `Reminder preview: review ${first.card.name} before ${dateLabel(first.date)}. Check the latest statement for the actual Direct Debit amount; no payment is authorised.`;
    const next = [new Date().toISOString() + " — " + text, ...history].slice(0, 10);
    setHistory(next); localStorage.setItem("credit-card-simulator-reminder-history-v1", JSON.stringify(next)); setMessage(text);
  };
  return <section className="panel" aria-labelledby="reminder-heading">
    <div className="row"><div><span className="eyebrow">REMINDER CONTROL CENTRE</span><h2 id="reminder-heading">Payment and Direct Debit review reminders</h2></div><span className="pill green">NO PAYMENT ACCESS</span></div>
    <p className="muted">This centre creates review reminders only. It never reads bank accounts, invents amounts, or pays one card from another.</p>
    <div className="controls">
      <label>Remind me (days before)<input aria-label="Reminder lead time in days" type="number" min="1" max="31" value={settings.leadDays} onChange={e => save({ ...settings, leadDays: Math.min(31, Math.max(1, Math.trunc(Number(e.target.value)) || 1)) })} /></label>
      <label>Timezone<select aria-label="Reminder timezone" value={settings.timezone} onChange={e => save({ ...settings, timezone: e.target.value })}><option>Europe/London</option><option>UTC</option></select></label>
      <button onClick={() => downloadICS(cards, settings.enabled, settings.leadDays, settings.timezone)}>Download calendar (.ics)</button>
      <button onClick={preview}>Preview next reminder</button>
    </div>
    {message && <p className="scenario-message" role="status">{message}</p>}
    <h3>Enabled cards</h3>
    <div className="saved-scenario-list">{cards.map(card => <label className="saved-scenario" key={card.name}><span><b>{card.name}</b><small>{card.paymentDueDate || card.directDebitDate || (card.dd ? `Previously recorded DD day ${card.dd}` : "No confirmed date supplied")}</small></span><input aria-label={`Enable reminders for ${card.name}`} type="checkbox" checked={settings.enabled[card.name] !== false} disabled={!card.dd && !card.paymentDueDate && !card.directDebitDate} onChange={e => save({ ...settings, enabled: { ...settings.enabled, [card.name]: e.target.checked } })} /></label>)}</div>
    <h3>Recorded payment and collection schedule</h3>
    <table><thead><tr><th>Card</th><th>Event</th><th>Recorded date</th><th>Reminder date</th><th>Amount</th></tr></thead><tbody>{schedule.map(({ card, date, kind }) => { const reminder = new Date(date); reminder.setUTCDate(reminder.getUTCDate() - settings.leadDays); return <tr key={card.name + kind}><td>{card.name}</td><td>{kind}</td><td>{dateLabel(date)}</td><td>{dateLabel(reminder)}</td><td>Check statement</td></tr>; })}</tbody></table>
    <h3>Preview history</h3>
    {history.length ? <ul>{history.map(item => <li key={item}>{item}</li>)}</ul> : <p className="muted">No preview reminders generated yet.</p>}
    <p className="muted"><b>Live email note:</b> the personal server reminder was configured and a test inbox delivery verified on 13 December 2026. It checks recorded statement dates daily at 08:00 UTC for 14-day, previous-day and deadline-day alerts. These device settings do not update the server schedule or dates; future months require confirmed dates. The browser does not send mail itself.</p>
  </section>;
}
