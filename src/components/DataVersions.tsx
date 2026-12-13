import { useRef, useState } from "react";
import type { Card } from "../model";
import { offerExport } from "../fileExport";
import { importPersonalData, parsePersonalData, readPersonalData, readWorkspace, WORKSPACE_KEY } from "../personalData";
import { publicDemo } from "../publicDemo";
const money = (amount?: number) => amount === undefined ? "Not supplied" : new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount);
export function DataVersions({ cards, onLoad }: { cards: Card[]; onLoad: (cards: Card[]) => void }) {
  const [data, setData] = useState(() => readPersonalData() || publicDemo);
  const [viewing, setViewing] = useState(() => readWorkspace()?.month || publicDemo.currentMonth);
  const [message, setMessage] = useState("");
  const [details, setDetails] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      if (file.size > 1000000) throw new Error("Choose a file smaller than 1 MB.");
      const parsed = parsePersonalData(JSON.parse(await file.text()));
      if (!window.confirm("Load the latest month as current data and keep the older snapshots? Export a backup first if you have unsaved changes.")) return;
      const saved = importPersonalData(parsed);
      setData(saved.data); setViewing(saved.current.month); onLoad(saved.current.cards.map(card => ({ ...card })));
      setMessage("Current cards and monthly history updated on this device. No cloud or email records were changed.");
    } catch (error) { setMessage(`Import failed: ${(error as Error).message}`); }
  };
  const load = (month: string) => {
    const version = data?.versions.find(item => item.month === month);
    if (!version || !window.confirm("Open this saved month? Unsaved workspace edits will be replaced; stored monthly snapshots will be kept.")) return;
    try { localStorage.setItem(WORKSPACE_KEY, JSON.stringify(version)); onLoad(version.cards.map(card => ({ ...card }))); setViewing(month); setMessage("Saved month opened. Editing the workspace does not change stored snapshots."); } catch { setMessage("The selected month could not be saved or opened."); }
  };
  return <aside className="home-screen-app" aria-label="Current and previous card data">
    <p><strong>PUBLIC DEMO · Simulation Only</strong> · December loads automatically on a new visit. November remains available in the month selector. Local workspace edits stay on this device.</p>
    <div className="row"><strong>{data ? `${viewing === data.currentMonth ? "Current data" : "Historical workspace"}: ${viewing}` : "Demo workspace · import your personal current and previous data"}</strong><div className="actions"><button onClick={() => input.current?.click()}>Import current and previous data</button>{data && <><select aria-label="View card data month" value={viewing} onChange={event => load(event.target.value)}>{data.versions.map(version => <option key={version.month} value={version.month}>{version.month}{version.month === data.currentMonth ? " · Current" : " · Previous"}</option>)}</select><button onClick={() => setDetails(!details)} aria-expanded={details}>Full card details</button><button onClick={() => offerExport(JSON.stringify(data, null, 2), "personal-card-data-backup.json", "application/json")}>Back up saved months</button></>}</div></div>
    <input className="visually-hidden" ref={input} type="file" accept="application/json,.json" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; void importFile(file); }} />
    {message && <p role="status">{message}</p>}
    {data && <p>{data.versions.find(version => version.month === viewing)?.source} Current workspace edits are saved on this device; stored monthly snapshots remain unchanged. Monthly History keeps the balance comparison.</p>}
    {details && <div style={{ overflowX: "auto" }}><table><thead><tr><th>Card</th><th>Limit</th><th>Balance / spent</th><th>Available reported</th><th>Statement balance</th><th>Payment deadline</th><th>Minimum due</th><th>DD collection</th><th>DD amount scheduled</th><th>Notes</th></tr></thead><tbody>{cards.map(card => <tr key={card.name}><td>{card.name}</td><td>{money(card.limit)}{card.previousLimit !== undefined && card.limit < card.previousLimit && <strong> · Decreased {money(card.previousLimit - card.limit)}</strong>}{card.limitSource && <small> · {card.limitSource}</small>}</td><td>{money(card.balance)}</td><td>{money(card.availableReported)}</td><td>{money(card.statementBalance)}</td><td>{card.paymentDueDate || (card.usualPaymentDay ? `Usual day ${card.usualPaymentDay}; confirm monthly` : "Not supplied")}</td><td>{money(card.minimumDue)}</td><td>{card.directDebitDate || (card.dd ? `Previously recorded day ${card.dd}; confirm monthly` : "Not supplied")}</td><td>{money(card.scheduledDirectDebitAmount)}</td><td>{card.notes}</td></tr>)}</tbody></table></div>}
  </aside>;
}
