# Interactive payment-plan progress

Open Allocation and use **Complete your simulated plan step by step**. This is an independent practice run using the selected card inputs and the existing zero-fee allocation rules.

- Only the next step can be completed. Duplicate clicks and out-of-order requests do not apply a transaction twice.
- Each card-funded step increases the funding card's debt and decreases the receiving card's debt by exactly the same whole-penny amount.
- Debit-account steps decrease simulated debit cash and total card debt. The starting debit cash is the plan's required outside funding, not a bank balance obtained from an account.
- Current practice-run balances, utilisation, total debt, remaining debit funding and above-target card count update after each completed step.
- Undo rolls back only the latest completed step. Reset returns this run to its opening position after confirmation.
- The completed-step history shows recorded click times and before/after total debt. Times are not bank settlement dates.
- Export simulation progress produces a JSON report with opening inputs, completed ledger events, current balances and the remaining debit requirement. The export is not automatically imported or synced elsewhere.

## Storage and isolation

Progress uses `cc-simulated-plan-progress-v1` in device local storage. A run is identified by the snapshot month, full card inputs, rules version and calculated step sequence. A different month, changed card input or different step sequence starts a separate run. Reloading or returning to the same unchanged dataset resumes its run. Up to 20 recent runs are retained; export reports before clearing browser storage or changing devices. Progress is not cloud-synced.

The tracker never writes card inputs, historical snapshots, Supabase reminder dates or payment-status records. A completed practice step does not mark any real bill paid or suppress reminder emails. The original full-plan illustration and its exports remain unchanged; they describe the full plan rather than the current practice position.

## Verification

Unit tests cover conservation through every prefix, exact debit cash roll-forward, full completion, no negative balances, duplicate/out-of-order prevention, undo, corrupt saved data and isolation between months/edited cards. Mobile browser tests complete and undo steps, reload and resume, finish the 11-step December run, export a report, reset, and verify that saved card/history records remain unchanged.
