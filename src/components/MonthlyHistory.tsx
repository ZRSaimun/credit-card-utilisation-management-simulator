import { useRef, useState } from "react";
import type { Card } from "../model";
import { offerExport } from "../fileExport";
import { balanceTotal, compareSnapshots, HISTORY_KEY, parseMonthlyHistory, type BalanceSnapshot } from "../monthlyHistory";
const money = (value: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(value);
const monthLabel = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const localDate = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };
export function MonthlyHistory({ cards }: { cards: Card[] }) {
  const [history, setHistory] = useState<BalanceSnapshot[]>(() => { try { return parseMonthlyHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) || "null")); } catch { return []; } });
  const [asOf, setAsOf] = useState(localDate);
  const [source, setSource] = useState("Manually recorded simulator balances; not bank verified.");
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const persist = (next: BalanceSnapshot[]) => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify({ format: "cc-monthly-history-v1", snapshots: next }));
    setHistory(next);
  };
  const record = () => {
    try {
      const month = asOf.slice(0, 7);
      if (history.some(item => item.month === month) && !window.confirm(`Replace the saved ${monthLabel(month)} snapshot?`)) return;
      const snapshots = [...history.filter(item => item.month !== month), { month, asOf, source, cards: cards.map(({ name, balance }) => ({ name, balance })) }];
      persist(parseMonthlyHistory({ format: "cc-monthly-history-v1", snapshots }));
      setMessage("Monthly balance snapshot saved on this device.");
    } catch (error) { setMessage(String((error as Error).message)); }
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      if (file.size > 250000) throw new Error("History file must be smaller than 250 KB.");
      const imported = parseMonthlyHistory(JSON.parse(await file.text()));
      if (history.some(item => imported.some(next => next.month === item.month)) && !window.confirm("Replace existing snapshots for matching months? Other months will be kept.")) return;
      const next = [...history.filter(item => !imported.some(next => next.month === item.month)), ...imported].sort((a,b) => a.month.localeCompare(b.month));
      persist(parseMonthlyHistory({ format: "cc-monthly-history-v1", snapshots: next }));
      setMessage("Monthly history imported. Card Management and cloud records were not changed.");
    } catch (error) { setMessage(`Import failed: ${(error as Error).message}`); }
  };
  return <section className="panel" aria-labelledby="monthly-history-heading">
    <span className="eyebrow">MONTHLY BALANCE HISTORY</span>
    <h2 id="monthly-history-heading">Compare your balances month by month</h2>
    <p>Total outstanding balances, not the minimum payment bill or the sum of statement balances. Each month is a dated snapshot, not necessarily a month-end figure. Data stays on this device unless you export it.</p>
    <div className="controls"><label>Snapshot date<input type="date" value={asOf} onChange={event => setAsOf(event.target.value)} /></label><label>Source / limitations<input value={source} maxLength={500} onChange={event => setSource(event.target.value)} /></label><button onClick={record}>Record current card balances</button><button onClick={() => input.current?.click()}>Import monthly history</button><input className="visually-hidden" ref={input} type="file" accept=".json,application/json" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; void importFile(file); }} /><button disabled={!history.length} onClick={() => offerExport(JSON.stringify({ format: "cc-monthly-history-v1", snapshots: history }, null, 2), "monthly-balance-history.json", "application/json")}>Export history backup</button></div>
    {message && <p role="status">{message}</p>}
    {!history.length ? <p className="callout">No monthly history yet. Import your prepared history file, or record a snapshot from the balances currently entered in Cards. Existing demo values are never silently treated as your real monthly bill.</p> : <>
      <div className="table-scroll"><table><thead><tr><th>Month</th><th>Snapshot date</th><th>Accounts</th><th>Total balance</th><th>Change from previous entry</th><th>Same-account change</th><th>Source / limitations</th><th>Action</th></tr></thead><tbody>{history.map((snapshot, index) => {
        const comparison = index ? compareSnapshots(history[index - 1], snapshot) : null;
        return <tr key={snapshot.month}><td>{monthLabel(snapshot.month)}</td><td>{snapshot.asOf || "Not specified"}</td><td>{snapshot.cards.length}</td><td><strong>{money(balanceTotal(snapshot))}</strong></td><td>{comparison ? `${comparison.change > 0 ? "+" : ""}${money(comparison.change)}` : "Baseline"}</td><td>{comparison ? `${comparison.matchedChange > 0 ? "+" : ""}${money(comparison.matchedChange)}` : "—"}{comparison && (comparison.added.length > 0 || comparison.removed.length > 0) && <small> · {comparison.added.length} newly tracked; {comparison.removed.length} no longer listed. Previous balances for newly tracked accounts are unknown.</small>}</td><td>{snapshot.source}</td><td><button onClick={() => { if (window.confirm(`Delete ${monthLabel(snapshot.month)} history? Export a backup first if needed.`)) { try { persist(history.filter(item => item.month !== snapshot.month)); } catch { setMessage("History could not be saved; nothing was removed."); } } }}>Delete</button></td></tr>;
      })}</tbody></table></div>
      {history.map(snapshot => <details key={snapshot.month}><summary>{monthLabel(snapshot.month)} — card breakdown ({money(balanceTotal(snapshot))})</summary><table><thead><tr><th>Card</th><th>Outstanding balance</th></tr></thead><tbody>{snapshot.cards.map(card => <tr key={card.name}><td>{card.name}</td><td>{money(card.balance)}</td></tr>)}</tbody></table></details>)}
      <p className="muted">A balance increase alone does not identify spending, interest or repayments. Changes in which accounts are tracked can alter the total. Keep consistent card names for the same-account comparison. Export a backup before clearing browser storage or switching devices.</p>
    </>}
  </section>;
}
