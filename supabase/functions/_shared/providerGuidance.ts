// Human-reviewed official UK provider guidance, not account-specific eligibility.
// No runtime web scraping or AI-generated lending recommendations in emails.
export const REVIEWED_ON = "2026-12-12";
const guidance = [
  { names: ["capital one"], provider: "Capital One", url: "https://www.capitalone.co.uk/support/credit-limit-increases", tip: "Capital One says it will contact you when an increase is available. Keep contact details current, make payments on time and stay within your limit. Pay more than the minimum if affordable; do not spend extra to seek an increase." },
  { names: ["aqua"], provider: "Aqua", url: "https://www.aquacard.co.uk/faqs/credit-limit-and-score", tip: "You can ask Aqua about an increase. It assesses affordability and account management over several months. Check your credit-limit offer preferences in the app or Online Account Manager; pay the statement's requested amount on time and stay within your limit." },
  { names: ["santander"], provider: "Santander", url: "https://www.santander.co.uk/personal/support/credit-cards/your-credit-card-limit", tip: "In Santander's app select your credit card, More options, then Manage credit limit to see any available increase. If none is available, contact Santander to discuss a review. Only consider a limit you can afford." },
  { names: ["natwest"], provider: "NatWest", url: "https://www.natwest.com/support-centre/help-with-your-product/credit-card/how-do-i-change-my-credit-card-limit.html", tip: "In NatWest's app select the card, the three-dot menu, then Manage Credit Limit. Online Banking also supports requests and asks for annual income and the requested limit. Provide accurate current details; approval is not guaranteed." },
  { names: ["amex", "american express"], provider: "American Express", url: "https://www.americanexpress.com/en-gb/customer-service/payments-and-billings/faq.credit-limit-increase.html", tip: "For an American Express credit card, limit changes can be requested in the Amex app or Online Account, or discussed with Customer Care. Confirm whether your Gold product is a credit card or a legacy charge card first; the rules differ." },
  { names: ["m&s", "marks and spencer", "marks & spencer"], provider: "M&S Bank", url: "https://bank.marksandspencer.com/credit-card/card-support/credit-limit/", tip: "M&S requires at least six statements and no limit change within the last six months to request an increase. In its app choose Your products, the three dots, Change Credit Limit, then Credit Limit Increase. A requested increase leaves a hard credit search and can affect your credit score." },
  { names: ["barclays rewards", "barclaycard"], provider: "Barclaycard", url: "https://www.barclaycard.co.uk/personal/customer/change-credit-limit", tip: "First confirm the card labelled Barclays Rewards is a Barclaycard credit card. For eligible Barclaycards, choose Cards, your card, then Manage credit limit in the app. The provider states at least four months since an increase or six months since a decrease; account eligibility still applies." },
];

export function providerGuidance(cardName: string) {
  const name = cardName.toLowerCase();
  return guidance.find(item => item.names.some(alias => name.includes(alias)));
}

export function buildReminderText(cardNames: string[], dueDate: string, now = new Date()) {
  // Old research must not silently continue as current advice. Fall back to links.
  const ageDays = (now.getTime() - Date.parse(`${REVIEWED_ON}T00:00:00Z`)) / 86400000;
  const fresh = ageDays >= 0 && ageDays <= 90;
  const clean = (name: string) => name.replace(/[\r\n\x00-\x1f]/g, " ");
  const cards = cardNames.map(clean);
  const tips = [...new Set(cards.map(name => providerGuidance(name)).filter(Boolean))].map(item =>
    `${item!.provider}: ${fresh ? item!.tip : "This guidance needs a fresh review. Check the provider's current rules before considering a limit change."}\nOfficial source: ${item!.url}`,
  );
  return [
    "Direct Debit review reminder — 14 days before the configured due date",
    ...cards.map(name => `${name} — configured due date ${dueDate}`),
    "Check each latest statement for the actual Direct Debit amount and collection date. Ensure your nominated bank account has sufficient cleared funds before collection. No payment has been made or authorised.",
    "Optional provider guidance — separate from your payment reminder",
    ...tips,
    ...(cards.some(name => !providerGuidance(name)) ? ["For any unrecognised card, check its provider's official support; no product-specific guidance has been inferred."] : []),
    `Sources reviewed ${REVIEWED_ON}. ${fresh ? "Provider rules can change; check the linked page before acting." : "Research is outside its 90-day review window; detailed tips have been withheld."}`,
    "A limit increase is not guaranteed and does not reduce debt. Do not increase spending to chase a higher limit or submit repeated applications. Check whether a request involves a credit search before proceeding. If your limit has been reduced, ask the provider about the reason and review your current affordability first. This app does not know your live balances, income, credit file or eligibility and does not submit applications or connect to banks.",
  ].join("\n\n");
}
