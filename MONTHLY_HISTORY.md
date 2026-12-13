# Monthly balance comparison

Open Monthly History in the app to compare total outstanding balances by month. This is not the total minimum payment due or the sum of statement balances. A snapshot can be recorded from the Cards screen's current inputs; the month comes from the snapshot date. Confirm the current inputs before recording. Historical entries are never automatically generated from the simulator's demo seed data.

History is stored locally, independently from saved scenarios and cloud data. Export monthly-history JSON backups separately before clearing app/browser storage, switching devices or deleting the app. Import merges months and asks before replacing matching months. Importing history does not overwrite Card Management inputs or send anything to Supabase.

A private prepared file can populate earlier months. Schema: `{"format":"cc-monthly-history-v1","snapshots":[{"month":"YYYY-MM","asOf":null,"source":"Baseline supplied by user; exact date unknown","cards":[{"name":"Example card","balance":123.45}]}]}`. Use an ISO date within the month when known; otherwise `null`. Months assigned to an earlier baseline must be clearly qualified in the source note. Source and date distinguish a monthly snapshot from verified month-end statements. Do not commit personal balance-history files into this public repository.

The comparison shows total tracked balance changes separately from changes on accounts present in both snapshots. Accounts missing from a later snapshot are not assumed repaid. Accounts first appearing in a later snapshot are labelled newly tracked; their earlier balances are unknown. Use consistent card names. A higher total alone does not establish new spending or any particular amount repaid.
