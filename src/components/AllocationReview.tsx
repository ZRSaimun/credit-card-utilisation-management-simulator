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
    <section className="funding-view" aria-labelledby="funding-view-heading">
      <h3 id="funding-view-heading">Which card takes new debt, and which card is paid down?</h3>
      <p>This is the funding-side view of the same illustration. If a suitable lender-supported transfer exists, the card in the first column takes on the amount and the card in the second column owes that amount less. This does not confirm cash withdrawal or a direct card-to-card payment facility.</p>
      <div className="table-scroll" role="region" aria-label="Hypothetical funding direction" tabIndex={0}><table><thead><tr><th>Card taking new debt</th><th>Card paid down</th><th>Illustrated amount</th></tr></thead><tbody>{audit.fundingView.map((r, i) => <tr key={i}><td><b>{r.takesNewDebt}</b><small>Debt increases</small></td><td><b>{r.debtReducedOn}</b><small>Debt decreases</small></td><td><b>{gbp(r.amount)}</b></td></tr>)}</tbody></table></div>
      {!audit.fundingView.length && <p>No redistribution route is available or needed under these ceilings.</p>}
      <h3>How much room does each lower-use card have?</h3>
      <p>Available credit is not the same as room below 50%, and neither is a confirmed cash limit. This plan uses only room below 50%.</p>
      <div className="table-scroll" role="region" aria-label="Room below fifty percent" tabIndex={0}><table><thead><tr><th>Card</th><th>Total available credit</th><th>Room below 50%</th><th>New debt in illustration</th></tr></thead><tbody>{audit.capacity.map(c => <tr key={c.name}><td>{c.name}</td><td>{gbp(c.availableCredit)}</td><td><b>{gbp(c.roomToFifty)}</b></td><td>{gbp(c.plannedNewDebt)}</td></tr>)}</tbody></table></div>
      {audit.capacity.some(c => c.name === 'Amex Gold') && <p className="callout"><b>Amex Gold example:</b> room below 50% is <b>{gbp(audit.capacity.find(c => c.name === 'Amex Gold')!.roomToFifty)}</b> using the entered limit and balance. The limit was calculated from your reported balance + available credit, not confirmed by the lender. Amex cash eligibility and limits must be checked separately; cash advances have fees and accrue interest. <a href="https://www.americanexpress.com/en-gb/customer-service/account-management/faq.withdraw-cash.html" target="_blank" rel="noopener noreferrer">Official Amex cash guidance</a> (reviewed 14 December 2026). The 0% illustration does not model a real cash withdrawal.</p>}
      <h3>Separate repayment still required after those moves</h3>
      <div className="table-scroll" role="region" aria-label="Separate repayments after redistribution" tabIndex={0}><table><thead><tr><th>Card</th><th>Debt after moves</th><th>Outside-funded repayment needed</th><th>Final debt</th></tr></thead><tbody>{audit.results.filter(r => r.repayment > 0).map(r => <tr key={r.name}><td>{r.name}</td><td>{gbp(r.afterTransfers)}</td><td><b>{gbp(r.repayment)}</b></td><td>{gbp(r.final)}</td></tr>)}</tbody></table></div>
      <p><b>Total outside-funded repayment required: {gbp(audit.repayment)}.</b> The first table alone does not get every card to 50%.</p>
      <details lang="bn"><summary>বাংলায় বুঝুন: কোন কার্ডের ঋণ বাড়বে, কোনটির কমবে?</summary><p>প্রথম কলামের কার্ডে নতুন ঋণ যোগ হবে, দ্বিতীয় কলামের কার্ডের ঋণ কমবে। এটি শুধু একই হিসাবের উল্টো দিকের দৃশ্য। সব available credit ব্যবহার করলে কার্ডটি ৫০% ছাড়াতে পারে, তাই এখানে শুধু ৫০% পর্যন্ত জায়গা ধরা হয়েছে। মোট ঋণ কমে না—উপরে দেখানো আলাদা পরিশোধও প্রয়োজন। কোনো কার্ড থেকে টাকা তোলা বা ট্রান্সফার করা যাবে কি না, এই সিমুলেশন তা নিশ্চিত করে না।</p></details>
    </section>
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
