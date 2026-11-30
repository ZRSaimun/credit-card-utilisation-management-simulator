# Product roadmap status

## Implemented

1. Supabase cloud scenario storage with row-level security and version history.
2. Clerk/Supabase authentication hooks and protected cloud save flow.
3. Resend edge functions and scheduled Direct Debit reminder worker.
4. Stripe checkout/webhook scaffolding and Pro upgrade control.
5. PostHog event tracking and page-view/session configuration.
6. Error boundary, loading states, metadata, favicon and no-JavaScript fallback.
7. Input validation, accessible labels, responsive dashboard, dark mode and presentation mode.
8. Scenario save/load/import/export, CSV/Excel/PDF/report exports.
9. Monthly cash-flow cycle, Direct Debit date map, funding checks and reconciliation.
10. Reminder Control Centre: lead-time setting, timezone, per-card enable/disable, upcoming schedule, preview history and `.ics` calendar export.

## Operational setup still required

- Verify the Resend sending domain DKIM record; SPF is already configured. Until DKIM is verified, delivery may be unreliable.
- Keep API keys only in Supabase/hosting secrets. Never put `RESEND_API_KEY`, Stripe secret keys or a Supabase service-role key in Vite client variables.
- Configure the production Clerk, Stripe, PostHog and Supabase environment variables in the deployment environment and run one end-to-end test.

## Deliberately not automated

- No bank connection, payment initiation, credit-card-to-credit-card transfer, or invented Direct Debit amount is implemented. Those require regulated provider APIs, explicit user consent, and a separate security/compliance review.
