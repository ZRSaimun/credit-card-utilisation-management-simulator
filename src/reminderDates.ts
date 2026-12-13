import type { Card } from "./model";
/** Date-only UTC values; determine today's date in the selected timezone first. */
export function nextDueDate(day: number, from = new Date(), timezone = "Europe/London") {
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new RangeError("Due day must be 1–31");
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(from);
  const value = (type: string) => Number(parts.find(part => part.type === type)?.value);
  const year = value("year"), month = value("month") - 1;
  const today = Date.UTC(year, month, value("day"));
  const due = (offset: number) => new Date(Date.UTC(year, month + offset, Math.min(day, new Date(Date.UTC(year, month + offset + 1, 0)).getUTCDate())));
  return due(0).getTime() >= today ? due(0) : due(1);
}

export function calendarAlarm(leadDays: number) {
  return ["BEGIN:VALARM", `TRIGGER:-P${Math.min(31, Math.max(0, Math.trunc(leadDays)))}D`, "ACTION:DISPLAY", "DESCRIPTION:Check latest statement and payment or collection status", "END:VALARM"];
}

export function cardReminderDates(cards: Card[], timezone = "Europe/London", now = new Date()) {
  return cards.flatMap(card => {
    const entries: { card: Card; date: Date; kind: string }[] = [];
    if (card.paymentDueDate) entries.push({ card, date: new Date(`${card.paymentDueDate}T00:00:00Z`), kind: "Payment deadline" });
    if (card.directDebitDate) entries.push({ card, date: new Date(`${card.directDebitDate}T00:00:00Z`), kind: "DD collection" });
    else if (card.dd) entries.push({ card, date: nextDueDate(card.dd, now, timezone), kind: "Previously recorded DD day — verify" });
    return entries;
  }).sort((a,b) => a.date.getTime() - b.date.getTime());
}
