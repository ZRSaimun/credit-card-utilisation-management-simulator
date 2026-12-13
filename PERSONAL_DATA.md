# Current data and previous months

## Public demonstration defaults

On 13 December 2026 the owner explicitly authorised publishing the supplied card balances, limits and dates as demo data. `src/publicDemoData.json` now contains the November baseline and December update. A fresh visit automatically loads December into Dashboard and Cards, with November selectable and Monthly History populated. No import is required to view these public examples. November remains an earlier assignment baseline, not verified month-end statements. No account numbers, recipient email, credentials, tokens or API keys are included.

Existing locally edited workspaces are preserved instead of silently reset. The month selector can reopen stored versions. All records remain Simulation Only; publishing them does not configure server emails, connect to banks or create payments.

Use **Import current and previous data** above the navigation to import a private `cc-personal-data-v1` JSON file. It loads the latest snapshot into the actual Cards/Dashboard workspace and preserves complete older snapshots. It also populates Monthly History with balance comparisons. No personal dataset is embedded into this public repository.

The month selector opens any saved month in the workspace. The label distinguishes current data from a historical workspace. Full card details shows credit limits, current balances, supplied available credit, statement balances, minimum payments, exact monthly payment deadlines and separate scheduled Direct Debit dates/amounts. Limit decreases are flagged when an earlier limit was supplied. Calculated limits retain their source notes. Missing values remain unspecified; a due date is never assumed to be a DD collection date.

Imported records and subsequent workspace edits persist on this device. Saved monthly snapshots are separate copies and are not overwritten when you edit the workspace or view another month. Switching saved months replaces workspace edits, with confirmation. Use existing scenario saving for a separate working draft. **Back up saved months** exports stored snapshots, not unsaved workspace changes. Importing an update merges months and asks for confirmation before applying its snapshot records. It does not delete older months absent from the incoming file.

Actual DD dates are used only in their explicit month by the simulator. Unknown collection dates are not guessed from payment deadlines. Local reminders/calendar exports show distinct event types. Usual statement days are labelled as usual days. These remain review aids, not proof of payment, a new DD mandate or a bank connection. Reported available credit may differ from limit minus balance because of pending transactions; the provided figure is retained.

The import does not enroll records in the server email system or update Supabase. That requires verified project access and a separately tested deployment. Clearing browser/app storage can remove local data; keep backups. Separate Safari and Home Screen installations may need their own import. Offline availability requires an initial online load and completed cache.
