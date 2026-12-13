import { useMemo } from 'react';
import { buildAllocationAudit } from '../allocationAudit';
import { Card, formatGBP as gbp } from '../model';

export default function AllocationReview({ cards }: { cards: Card[] }) {
  const audit = useMemo(() => buildAllocationAudit(cards), [cards]);
  return <section className="allocation-review" aria-labelledby="allocation-review-heading">
    <h3 id="allocation-review-heading">Illustration: move debt, then model repayment</h3>
    <p>Each route moves an existing debt balance. The first card owes less; the second card owes more. It is not a cash payment from the first card to the second.</p>
    <div className="plan-totals"><div><span>Opening total debt</span><b>{gbp(audit.opening)}</b></div><div><span>After debt moves · unchanged</span><b>{gbp(audit.afterTransfers)}</b></div><div><span>Outside funds still needed</span><b>{gbp(audit.repayment)}</b></div></div>
    <p className="callout">0% transfer-fee illustration only. Routes assume balance transfers are permitted; provider eligibility and restrictions are not checked. The custom preview has its own editable fee. No route is a payment instruction.</p>
    <div className="debt-routes">{audit.routes.map((r, i) => <article className="debt-route" key={i} aria-label={`Debt move ${i + 1}`}>
      <div className="route-heading"><span>Debt move {i + 1}</span><strong>{gbp(r.amount)}</strong></div>
      <div className="debt-route-grid"><div><span className="debt-direction">Debt decreases on</span><h4>{r.source}</h4><b>{gbp(r.sourceBefore)} → {gbp(r.sourceAfter)}</b><small>{r.sourceUtilBefore.toFixed(2)}% → {r.sourceUtilAfter.toFixed(2)}%</small></div>
      <div><span className="debt-direction">Debt increases on</span><h4>{r.destination}</h4><b>{gbp(r.destinationBefore)} → {gbp(r.destinationAfter)}</b><small>{r.destinationUtilBefore.toFixed(2)}% → {r.destinationUtilAfter.toFixed(2)}%</small></div></div>
      <p>Combined debt change: <b>£0.00</b> · balances follow the preceding moves.</p>
    </article>)}</div>
    {!audit.routes.length && <p>No debt redistribution is needed or available under the 50% ceilings.</p>}
    <h3>Card-by-card reconciliation</h3><p>Final balances below require both the illustrated debt moves and the listed repayments. They are not changes to your saved cards.</p>
    <div className="table-scroll" role="region" aria-label="Allocation reconciliation" tabIndex={0}><table><thead><tr><th>Card</th><th>Opening debt</th><th>Debt moved away</th><th>Debt added</th><th>After moves</th><th>Repayment needed</th><th>Final debt</th><th>Final use</th></tr></thead><tbody>{audit.results.map(r => <tr key={r.name}><td>{r.name}</td><td>{gbp(r.opening)}</td><td>−{gbp(r.movedOut)}</td><td>+{gbp(r.movedIn)}</td><td>{gbp(r.afterTransfers)}</td><td>{gbp(r.repayment)}</td><td>{gbp(r.final)}</td><td>{r.finalUtil.toFixed(2)}%</td></tr>)}</tbody></table></div>
    <div className="callout"><b>{gbp(audit.opening)} − {gbp(audit.repayment)} = {gbp(audit.closing)}</b><br/>Transfers conserve total debt. The repayment is a separate requirement funded from outside these card balances.</div>
  </section>;
}
