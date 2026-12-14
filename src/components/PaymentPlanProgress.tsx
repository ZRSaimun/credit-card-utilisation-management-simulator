import { useEffect, useMemo, useState } from 'react';
import type { Card } from '../model';
import { formatGBP as gbp } from '../model';
import { offerExport } from '../fileExport';
import { advancePlan, mergeStoredRun, PLAN_PROGRESS_KEY, readStoredRun, replayPlan, undoPlan } from '../planProgress';

export default function PaymentPlanProgress({ cards, signature }: { cards: Card[]; signature: string }) {
  const initial = useMemo(() => replayPlan(cards, 0), [cards]);
  const [run, setRun] = useState(() => { try { return readStoredRun(localStorage.getItem(PLAN_PROGRESS_KEY), signature, initial.audit.paymentSteps.length); } catch { return { signature, completedAt: [] }; } });
  const [message, setMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const view = useMemo(() => replayPlan(cards, run.completedAt.length), [cards, run]);
  useEffect(() => {
    if (!dirty) return;
    try { localStorage.setItem(PLAN_PROGRESS_KEY, mergeStoredRun(localStorage.getItem(PLAN_PROGRESS_KEY), run)); setMessage('Simulation progress saved on this device.'); }
    catch { setMessage('Progress is available for this visit but could not be saved. Export a progress report before leaving.'); }
  }, [run, dirty]);
  const complete = (index: number) => { setRun(previous => advancePlan(previous, index, view.audit.paymentSteps.length, new Date().toISOString())); setDirty(true); };
  const backup = () => offerExport(JSON.stringify({ format: 'cc-simulated-plan-run-v1', simulationOnly: true, rules: 'Card-funded transfers allowed; 0% fees; no interest', run, openingCards: cards, ledger: view.ledger, currentCards: view.currentCards, remainingDebit: view.remainingDebit }, null, 2), 'simulated-payment-progress.json', 'application/json');
  return <section className="payment-progress" aria-labelledby="payment-progress-heading">
    <div className="row"><div><span className="eyebrow">INTERACTIVE SIMULATION</span><h3 id="payment-progress-heading">Complete your simulated plan step by step</h3></div><span className="pill green">SIMULATION ONLY</span></div>
    <p>Complete the steps in order to test the plan. These controls only update this practice run. They do not send payments, mark real bills paid, change email reminders, or overwrite your saved card/monthly data.</p>
    <label className="progress-label" htmlFor="payment-plan-progress">Completed simulated steps: <b>{view.completed} of {view.audit.paymentSteps.length}</b></label>
    <progress id="payment-plan-progress" max={Math.max(1, view.audit.paymentSteps.length)} value={view.completed} />
    <div className="plan-totals" aria-live="polite"><div><span>Current simulated card debt</span><b>{gbp(view.totalDebt)}</b></div><div><span>Remaining debit funding to apply</span><b>{gbp(view.remainingDebit)}</b></div><div><span>Cards above 50% in this run</span><b>{view.currentCards.filter(c => c.utilisation > 50).length}</b></div></div>
    <div className="actions"><button onClick={() => { setRun(undoPlan); setDirty(true); }} disabled={!view.completed}>Undo last simulated step</button><button disabled={!view.completed} onClick={() => { if (window.confirm('Reset this practice run? Saved cards, monthly history and email reminders will stay unchanged.')) { setRun({ signature, completedAt: [] }); setDirty(true); } }}>Reset simulation progress</button><button onClick={backup}>Export simulation progress</button></div>
    {message && <p role="status">{message}</p>}
    {view.finished && <p className="callout" role="status">{view.audit.paymentSteps.length ? 'Simulation complete.' : 'No steps required for this dataset.'} {view.allWithinTarget ? 'Every card in this run is at or below 50%.' : 'Some cards remain above target.'} Remaining debit funding: {gbp(view.remainingDebit)}. Saved card inputs have not changed.</p>}
    <ol className="progress-steps">{view.audit.paymentSteps.map((step, index) => {
      const done = index < view.completed;
      const next = index === view.completed;
      return <li key={step.step} className={done ? 'step-done' : next ? 'step-next' : ''} aria-current={next ? 'step' : undefined}>
        <div className="row"><div><small>Step {step.step} · {step.type}</small><h4>{step.from} → {step.to}</h4><strong>{gbp(step.amount)}</strong></div><span>{done ? 'Completed in simulation' : next ? 'Next step' : 'Waiting for earlier steps'}</span></div>
        <button disabled={!next} onClick={() => complete(index)} aria-label={`Complete simulated step ${step.step}`}>{done ? 'Completed' : `Complete simulated step ${step.step}`}</button>
        {done && <small className="completed-time">Recorded {new Date(run.completedAt[index]).toLocaleString('en-GB')}</small>}
      </li>;
    })}</ol>
    <h3>Current card balances in this practice run</h3>
    <div className="table-scroll" role="region" aria-label="Live simulated card balances" tabIndex={0}><table><thead><tr><th>Card</th><th>Opening balance</th><th>Current simulated balance</th><th>Utilisation</th><th>Status</th></tr></thead><tbody>{view.currentCards.map((card, index) => <tr key={card.name}><td>{card.name}</td><td>{gbp(cards[index].balance)}</td><td>{gbp(card.balance)}</td><td>{card.utilisation.toFixed(2)}%</td><td>{card.utilisation > 50 ? 'Above 50%' : 'At or below 50%'}</td></tr>)}</tbody></table></div>
    <details><summary>Completed-step transaction history ({view.ledger.length})</summary><p>Completion times record when you clicked in this practice run, not bank processing dates.</p><div className="table-scroll"><table><thead><tr><th>Step</th><th>Recorded</th><th>From → To</th><th>Amount</th><th>Total debt before → after</th></tr></thead><tbody>{view.ledger.map((event, i) => <tr key={event.step}><td>{event.step}</td><td>{new Date(run.completedAt[i]).toLocaleString('en-GB')}</td><td>{event.from} → {event.to}</td><td>{gbp(event.amount)}</td><td>{gbp(event.totalBefore)} → {gbp(event.totalAfter)}</td></tr>)}</tbody></table></div></details>
    <p className="muted">Progress is separate for each dataset/month and survives reloads on this device. Up to 20 recent plan runs are retained. Editing card inputs starts a different run; the illustration below always shows the full original plan.</p>
  </section>;
}
