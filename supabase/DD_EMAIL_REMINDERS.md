# Automatic email reminders

**Live status verified 13 December 2026:** the Credit account now accesses the correct project. The canonical personal function is `card-reminders`; its single daily cron, December deadlines and one inbox-delivered test have been verified. See [PAYMENT_DEADLINE_REMINDERS.md](PAYMENT_DEADLINE_REMINDERS.md) for the current implementation and evidence. Earlier blocked/deployment notes below are historical and must not be treated as the current live state.

For the new **14-day, previous-day and deadline-day** engine using verified monthly payment deadlines and separate DD collection dates, see [PAYMENT_DEADLINE_REMINDERS.md](PAYMENT_DEADLINE_REMINDERS.md). It is not live or scheduled merely because its source is committed. Do not run overlapping reminder schedules.

## Provider guidance (reviewed 12 December 2026)

`_shared/providerGuidance.ts` adds official UK provider guidance to each matching reminder, including the source URL and research date. Tips are deduplicated by provider when several cards share a due date. No payment amount, account eligibility, approved limit or credit score is inferred. M&S's hard-search warning is included. Detailed tips expire after 90 days and are replaced with a request to check the official page until the research is reviewed again. This is curated research, not an automatic live web search on each send.

The app's card names and limits do not establish the exact product variant. Confirm Barclays Rewards is a Barclaycard credit card and whether Amex Gold is a credit or legacy charge card. No extra cards are enrolled by this change.

**Deployment status:** this repository contains `send-dd-reminders`. The previously described personal deployment is named `card-reminders` and uses different secrets/log tables. Do not replace it with this function or deploy both schedules blindly. Inspect its deployed source, preserve its cron-secret authentication and delivery idempotency, then import this renderer into its email body. Access to inspect that live function was denied on 12 December 2026, so this repository update is not proof of live email activation or delivery. GitHub Pages deployment does not deploy Supabase functions. Verify the sending domain, cron configuration and one authorised test delivery after access is restored.

After applying the migration, add your recipient email privately in Supabase SQL Editor, then add the nine cards using that recipient ID. The migration stores only card names and due days; it does not connect to banks or store Direct Debit amounts.

```sql
insert into public.reminder_recipients (email) values ('YOUR_EMAIL') returning id;
-- Use the returned id below for recipient_id.
insert into public.reminder_cards (recipient_id, card_name, due_day) values
('RECIPIENT_UUID','Aqua £3,450',25),('RECIPIENT_UUID','Aqua £2,700',23),
('RECIPIENT_UUID','Santander £3,300',1),('RECIPIENT_UUID','Santander £6,800',23),
('RECIPIENT_UUID','NatWest £4,200',28),('RECIPIENT_UUID','Amex Gold',30),
('RECIPIENT_UUID','Capital One £2,250',20),('RECIPIENT_UUID','Capital One £1,000',15),
('RECIPIENT_UUID','M&S Bank £5,400',10);
```

Set these Supabase Edge Function secrets:

- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL` (a sender verified in Resend)
- `SUPABASE_SERVICE_ROLE_KEY`

Deploy:

```bash
supabase db push
supabase functions deploy send-dd-reminders --no-verify-jwt
supabase secrets set RESEND_API_KEY=... RESEND_FROM_EMAIL="Credit Card Simulator <reminders@your-domain>"
```

Schedule `send-dd-reminders` once daily in Supabase Edge Function scheduling/pg_cron. The function uses Europe/London time, checks cards exactly 14 days ahead, sends one email per due date, and logs sent reminders to prevent duplicates. The email always asks the user to check the latest statement for the actual amount and never initiates a payment.

