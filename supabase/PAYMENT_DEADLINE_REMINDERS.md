# Urgent statement deadline reminders

## Live pilot status — verified 13 December 2026

The **Credit** Supabase connection accesses the intended project; the earlier Primary connection did not. The existing `card-reminders` function has been updated in place with the tested personal-pilot wrapper. The original single daily cron job is retained at `0 8 * * *` UTC (08:00 GMT / 09:00 BST), with its existing Vault-held authentication secret. No second schedule is enabled.

The live database contains eleven user-supplied December payment deadlines plus the separate Amex DD collection date. Four matching prior 14-day acceptances were carried into the new per-offset ledger; all five original legacy records were preserved, including the older Aqua date as audit history rather than a current deadline. Future months require confirmed statement/collection dates and are not guessed. Minimum payment/DD amounts are not inferred.

One setup test was accepted by Resend and verified in the authorised recipient's Gmail INBOX on 13 December. Gmail reported DKIM, SPF and DMARC passing for the configured tripbhai.co.uk sender. Repeating the identical request replayed the same provider ID without a second email. Bad-secret HTTP access returned 401; authenticated dry-run and live-mode invocations returned 200 with zero matched events on the verification date. The sending key cannot read Resend domain/receipt metadata (HTTP 401); inbox verification supplied the actual delivery evidence. Existing working secrets were reused without reading or printing their values; no DNS records or bank/payment settings were changed.

Use **card-reminders** for the personal pilot. The separate `payment-deadline-reminders` and older `send-dd-reminders` examples are not additional active schedules. The old access-blocked notes elsewhere in historical documentation are superseded by this verified status. A deployment or acceptance record does not guarantee every future email delivery; monitor cron HTTP results and inbox delivery. The daily job must run after any newly supplied month has been entered privately in the server tables; browser/demo edits do not update those tables automatically.

The instructions below describe deployment mechanics and limitations; the access and sender blocker was resolved using the Credit connection.

## Dates and messages

The existing 14-day review is retained in the new engine, with two additional alerts: one calendar day before, and on the confirmed deadline. Urgent subjects say TOMORROW or TODAY, with `X-Priority: 1` and `Importance: high` headers. Email software may ignore priority and delivery is never guaranteed.

Record each month's exact `due_date` and mark `verified` only after checking the statement/collection notice. Use separate rows for `payment_due` and `direct_debit`; a collection date must never overwrite a payment deadline. Dates are not shifted for weekends or bank holidays, inferred from the last month, or populated with seminar balances. Next month's dates require a new verified record. Missing or unverified deadlines generate no urgent email. `user_marked_resolved` suppresses future alerts for that row only and is a manual declaration, never a bank verification. No amounts are invented; all messages tell the user to check the current statement.

Urgent alerts focus on checking received payments, existing DD arrangements and payment processing times. They do not instruct duplicate payments or promise that a payment initiated on the due date will arrive in time. Credit-limit tips remain separate from urgent action. There is no live bank access or payment capability.

## Deployment after access is restored

1. Inspect the existing live `card-reminders` implementation, secrets' presence (never values), recipient data, schedule, delivery logs and verified Resend sender. This repository's older `send-dd-reminders` and new engine use different tables from that personal deployment. Choose one active delivery path, preserve its idempotency, and avoid duplicate 14-day alerts.
2. Review/apply the new migration in the intended project. New tables have RLS and no anon/authenticated permissions; only the server service role can read/write them. No public browser UI can enroll or alter deadlines with these permissions.
3. Add explicit verified dates for the intended recipient privately. Do not commit personal card records or email addresses to this public repository.
4. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, verified `RESEND_FROM_EMAIL`, and a random `REMINDER_CRON_SECRET` of at least 32 characters in server secrets. No fallback sender is used.
5. Deploy `payment-deadline-reminders` with platform JWT verification disabled only when its own `x-reminder-secret` authentication is present. Configure the scheduled HTTP POST to use that header, with its secret read from Supabase Vault, never a literal in source control. Start with body `{"dryRun":true}`; it reads matches and does not send or write delivery logs. Live sending requires explicit `{"dryRun":false}`.
6. Invoke daily early enough in Europe/London time. For example, `0 8 * * *` UTC runs at 08:00 GMT / 09:00 BST; it is not fixed 08:00 London year-round. Dates are always evaluated in Europe/London. Inspect success/failure responses, provider acceptance and inbox delivery separately. Configure operational failure monitoring after selecting the hosting account; none is claimed active by this change.
7. Test a single authorised recipient before activating the schedule. Record dry-run, rejection of bad secrets, one provider-accepted delivery and duplicate suppression. Do not trigger all real recipients as a test.

The delivery key includes the deadline ID, exact date, event type and lead days. DB logs prevent repeated sends; Resend's idempotency key protects concurrent sends and log-failure retries within its 24-hour window. Provider acceptance is not proof of inbox delivery. Do not blindly replay an accepted-but-unlogged send after that window. Past dates are not sent later with misleading TODAY wording; missed scheduler runs need an operator review. No overdue-payment claim is inferred.

## Research checked 13 December 2026

- Aqua says payments must reach it by the statement deadline; manual payments close to DD collection may not reduce the DD: https://www.aquacard.co.uk/faqs/payments-transactions
- Amex warns additional payments within four working days before a scheduled DD may duplicate payment: https://www.americanexpress.com/en-gb/customer-service/payments-and-billings/faq.manual-payment.html
- Capital One states processing can take up to five working days: https://www.capitalone.co.uk/support/contact-us
- Santander identifies the statement's due date and minimum payment: https://www.santander.co.uk/personal/support/credit-cards/your-credit-card-repayments
- PayPal Credit displays the payment deadline after statement generation: https://www.paypal.com/uk/digital-wallet/ways-to-pay/credit-services/faqs
- Supabase scheduling with pg_cron/pg_net and Vault: https://supabase.com/docs/guides/functions/schedule-functions
- Resend idempotency: https://resend.com/docs/dashboard/emails/idempotency-keys

These are general rules. Exact cut-offs, available methods and collection status must be checked with the relevant provider; no universal safe "last time to pay" is calculated.
