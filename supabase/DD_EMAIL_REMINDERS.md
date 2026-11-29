# Automatic email reminders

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

