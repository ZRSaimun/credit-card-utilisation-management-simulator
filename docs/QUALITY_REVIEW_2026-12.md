# Website quality review — 13 December 2026

The application remains a simulation. No lender eligibility, bank access or payments are provided.

## Corrected in this review

- Allocation diagrams previously said “FROM/TO” and “Take from/Put into”, which could be mistaken for cash-payment direction. They now explicitly identify where debt decreases and increases, with sequential balances and utilisation before/after every move.
- The allocation result table previously illustrated independent paydowns, while the route map illustrated redistribution. A single penny-based allocation engine now powers the diagram, dashboard transfer totals, final reconciliation, report and Excel allocation sheets.
- Transfers conserve the opening debt. A separate repayment is required before the final balances can be claimed. Odd-penny limits use a whole-penny ceiling at or below 50%.
- The December dataset reconciles to £35,999.44 limits, £20,713.14 balances, £17,999.72 aggregate 50% ceiling and £2,713.42 repayment requirement. £1,424.42 can be redistributed under the hypothetical zero-fee routes. Earlier November data is preserved.
- Calendar tables distinguish exact payment deadlines from DD collections. Amex’s 17 December DD and 30 December payment deadline remain separate. Funding notes correctly identify collections rather than calling payment deadlines statements.
- Removed the obsolete hardcoded claim that Barclays has a confirmed DD on the 30th. Missing-date warnings derive from the cards being viewed.
- Utilisation chart includes a 50% reference line and red/amber/green bars. Textual card values remain available alongside the chart.
- Monthly snapshots and CSV now include fees and funded one-time repayments, so the displayed card roll-forward can be reconciled. The ledger displays total debt before and after each event.
- Monthly feasibility uses actual rounded fee events, rather than independently estimating unrounded charges.
- Reaching 50% overall is no longer treated as success when the actual monthly ledger still leaves an individual card above 50% or a requested DD unfunded. The cycle does not silently apply the independent redistribution illustration.
- Split monthly repayments and one-time allocations now use whole pennies, including when the last card has no balance and cannot absorb rounding. Ledger amounts, cash and balances round consistently to pence.
- The optional monthly fee was incorrectly labelled as a transfer fee despite being charged on new spending. Its existing behaviour is now explicitly labelled “scenario fee on new spending”; the separate allocation preview models actual simulated transfer fees on moved debt. Default remains 0%.
- Duplicate names and invalid money/APR/fee inputs are rejected. The cycle month control stays within 1–120 months, and clearing the start date does not crash the simulation.
- Mobile debt illustrations stack vertically; wide audit tables have their own scroll region. Keyboard focus and current-section semantics are clearer.

## Validation

- The 90-test unit suite covers allocation conservation, sequential route balances, the December reconciliation, the original £1,821 requirement, empty datasets, odd-penny limits, split repayments, rounded-fee reconciliation and aggregate versus individual utilisation, alongside existing financial, reminder and data-history tests.
- Production web and native web-asset builds are checked.
- Browser tests cover mobile allocation wording and reconciliation, navigation through every module, console errors, horizontal overflow, separate Amex deadlines and DD funding notes. Existing tests cover offline operation, PDF export and monthly history.
- The local browser binary download was unavailable in this workspace. Browser tests therefore run on the GitHub CI runner before merging; the workflow result is the authoritative outcome.

## Limits that remain explicit

- Allocation routes assume transfers are allowed. No real provider transfer permissions, offers or fees are verified. Plans are illustrations, not instructions.
- The allocation illustration and monthly cycle are independent scenarios; routes do not silently alter the saved card inputs or monthly ledger.
- The monthly cycle uses the recorded DD dates and the user’s requested repayment budget. It does not infer actual statement amounts. Missing collection dates can leave that budget unapplied.
- No interest is accrued in the monthly cycle. The financial mathematics lab is a separate educational calculator. Weekends, bank holidays, payment clearance times and actual lender DD rules are not predicted.
- Only explicitly recorded December deadlines are confirmed for reminders. Future statement dates and payment status must be supplied; a past deadline does not establish that payment was missed.
- Amex’s £6,599.44 limit is user-requested arithmetic (balance + available), not lender confirmation. Barclays’s supplied £300 limit has not decreased from the earlier supplied £300 baseline. NatWest decreased £500 to £3,700.
- Cloud authentication and delivery infrastructure are separate from local scenario storage. This UI review does not send additional test emails, change DNS or replace credentials.
- The main application bundle remains relatively large. Further code splitting and a broader assistive-technology audit would be useful follow-up work; this review does not claim production certification.

## বাংলা ব্যাখ্যা

এখানে তীর চিহ্ন দিয়ে টাকা পাঠানো বোঝানো হয়নি। এক কার্ডের ঋণ কমে এবং অন্য কার্ডের ঋণ বাড়ে। এতে মোট ঋণ কমে না। সব কার্ড ৫০% বা তার নিচে আনতে ডিসেম্বরের তথ্য অনুযায়ী আলাদাভাবে £২,৭১৩.৪২ পরিশোধের প্রয়োজন দেখানো হয়েছে। এটি শুধু হিসাবের উদাহরণ; কোনো আসল টাকা পাঠানো হয় না।
