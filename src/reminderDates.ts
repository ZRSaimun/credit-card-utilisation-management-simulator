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
  return ["BEGIN:VALARM", `TRIGGER:-P${Math.min(31, Math.max(1, Math.trunc(leadDays)))}D`, "ACTION:DISPLAY", "DESCRIPTION:Check latest statement for the actual Direct Debit amount", "END:VALARM"];
}
