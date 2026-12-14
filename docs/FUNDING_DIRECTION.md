# Understanding allocation direction

The English-only Allocation tab starts with one complete numbered payment plan, using the user’s imagined rules: card-funded payments are allowed, transfer fees are 0%, and interest is excluded. All nine card-funded moves and both outside-funded debit repayments appear in the same table. On a phone, rows stack into readable cards. The required starting debit cash is £2,713.42, not an observed bank balance; the simulated cash ends at £0. The page also retains two audit views:

1. **Funding-side summary:** card taking new debt, card paid down, amount.
2. **Debt movement audit:** old card debt decreases; new card debt increases, with sequential before/after figures.

The summary reverses the presentation of the original routes, not their accounting. In this simulation, the lower-use card funds the higher-use card regardless of actual lender facilities. The illustration does not verify lender eligibility, cash limits, product compatibility, transfer acceptance or fees. It is not a cash withdrawal/payment instruction.

The December Amex inputs are £2,430.44 balance + £4,169 available = £6,599.44 inferred limit. Its 50% ceiling is £3,299.72, leaving £869.28 of room below 50%. Available credit of £4,169 is not a cash withdrawal entitlement and cannot all be used while keeping this card at 50%.

The current deterministic plan uses Amex's £869.28 room to reduce Santander B's debt by £869.28. Other lower-use cards take the remaining illustrated debt moves. The total £1,424.42 redistribution leaves the same total debt. £1,413.18 on M&S and £1,300.24 on NatWest still require separate outside-funded repayments (£2,713.42 total).

Amex's official cash guidance, checked 14 December 2026, states that cash access depends on eligibility and separate limits, cash advances incur fees and interest, and the latest statement should be checked. The zero-fee allocation is not an Amex cash-advance calculation:
https://www.americanexpress.com/en-gb/customer-service/account-management/faq.withdraw-cash.html

Navigation: Dashboard → “See which card takes debt and which is paid down”, or Allocation. A direct visit with `#allocation` opens the tab. Excel exports include Funding Direction and Room Below Fifty sheets. All website text is English, including the Financial Math Lab. Excel includes a Complete Payment Plan sheet with both card-funded and debit-account steps.

All amounts use the selected dataset, not a live bank balance. Historical snapshots, reminder email logic and saved balances are unchanged by viewing this illustration.
