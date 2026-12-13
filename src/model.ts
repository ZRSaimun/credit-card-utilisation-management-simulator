import { buildAllocationAudit } from "./allocationAudit";
import { offerExport } from "./fileExport";
export type Card = {
  name: string;
  provider: string;
  limit: number;
  balance: number;
  statement?: number;
  dd?: number;
  apr?: number;
  fee?: number;
  notes?: string;
  availableReported?: number;
  statementBalance?: number;
  paymentDueDate?: string;
  directDebitDate?: string;
  minimumDue?: number;
  scheduledDirectDebitAmount?: number;
  usualPaymentDay?: number;
  previousLimit?: number;
  limitSource?: string;
};
export type Event = {
  date: string;
  type: string;
  source: string;
  destination: string;
  amount: number;
  reason: string;
  before: number;
  after: number;
  utilBefore: number;
  utilAfter: number;
  cashBefore?: number;
  cashAfter?: number;
};
export const initialCards: Card[] = [
  ["Capital One A", "Capital One", 2250, 0, 28, 20],
  ["Capital One B", "Capital One", 1000, 645, 22, 15],
  ["Barclays Rewards", "Barclays", 300, 35, 5, 30],
  ["Santander A", "Santander", 3300, 2006, undefined, 1],
  ["Santander B", "Santander", 6800, 4900, undefined, 23],
  ["Aqua A", "Aqua", 3450, 0, 7, 25],
  ["M&S Bank", "M&S", 5400, 4415, 14, 10],
  ["NatWest", "NatWest", 4200, 3220, 3, 28],
  ["Aqua B", "Aqua", 2700, 2100, 4, 23],
  ["Amex Gold", "Amex", 6400, 2400, 6, 30],
].map((x) => ({
  name: x[0] as string,
  provider: x[1] as string,
  limit: x[2] as number,
  balance: x[3] as number,
  statement: x[4] as number | undefined,
  dd: x[5] as number | undefined,
}));
export const formatGBP = (n: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
export function summary(cards: Card[]) {
  const limit = cards.reduce((a, c) => a + Math.round(c.limit * 100), 0) / 100,
    balance = cards.reduce((a, c) => a + Math.round(c.balance * 100), 0) / 100,
    target = limit * 0.5;
  return {
    limit,
    balance,
    target,
    available: limit - balance,
    util: limit > 0 ? +((balance / limit) * 100).toFixed(2) : 0,
    diff: Math.max(0, Math.ceil(Math.round(balance * 100) - target * 100 - 1e-7) / 100),
    above: cards.filter((c) => c.balance > c.limit * 0.5).length,
    below: cards.filter((c) => c.balance <= c.limit * 0.5).length,
  };
}
export function allocation(cards: Card[]) {
  return cards.map((c) => {
    const target = c.limit * 0.5,
      reduce = Math.max(0, c.balance - target);
    return {
      name: c.name,
      current: c.balance,
      target,
      reduce,
      result: c.balance - reduce,
      util: c.limit > 0 ? ((c.balance - reduce) / c.limit) * 100 : 0,
    };
  });
}
export function planTransfersToFiftyPercent(cards: Card[]) {
  const audit = buildAllocationAudit(cards);
  return {
    transfers: audit.routes,
    repayments: audit.results.filter(r => r.repayment > 0).map(r => ({ card: r.name, amount: r.repayment })),
    transferTotal: audit.transferred, repaymentTotal: audit.repayment,
    totalExcess: Math.round(cards.reduce((sum, c) => sum + Math.max(0, c.balance - c.limit / 2), 0) * 100) / 100,
    availableRoom: Math.round(cards.reduce((sum, c) => sum + Math.max(0, c.limit / 2 - c.balance), 0) * 100) / 100,
  };
}
export function totalFees(spend: number, fee: number, months: number) {
  return (spend * months * fee) / 100;
}
export function closingCardBalances(cards: Card[], events: Event[]) {
  return cards.map(card => {
    const last = [...events].reverse().find(event =>
      (event.source === card.name || event.destination === card.name) && typeof (event as Event & { cardAfter?: number }).cardAfter === "number");
    const balance = last ? (last as Event & { cardAfter: number }).cardAfter : card.balance;
    return { ...card, balance };
  });
}
export function feasibility(
  cards: Card[],
  o: {
    external: number;
    spend: number;
    payment: number;
    fee: number;
    months: number;
    actualFees?: number;
  },
) {
  const open = summary(cards).balance,
    fees = o.actualFees ?? totalFees(o.spend, o.fee, o.months),
    closing =
      open + o.spend * o.months + fees - o.payment * o.months - o.external;
  let label = "FEASIBLE",
    ok = true;
  if (closing > open && o.payment === 0) {
    label = "REQUIRES LOWER SPENDING";
    ok = false;
  } else if (closing > summary(cards).target && o.external === 0) {
    label = "FEASIBLE ONLY WITH EXTERNAL PAYMENT";
    ok = false;
  } else if (closing > summary(cards).target) {
    label = "IMPOSSIBLE UNDER CURRENT ASSUMPTIONS";
    ok = false;
  }
  return {
    label,
    ok,
    closing,
    fees,
    detail: `Opening ${formatGBP(open)} + spending ${formatGBP(o.spend * o.months)} + fees ${formatGBP(fees)} − repayments ${formatGBP(o.payment * o.months)} − one-time external payment ${formatGBP(o.external)} = ${formatGBP(closing)}.`,
  };
}
export function simulateCycle(
  cards: Card[],
  o: {
    start: string;
    months: number;
    spend: number;
    payment: number;
    external: number;
    fee: number;
    spendByCard?: Record<string, number>;
    startingCash?: number;
    monthlyCashInflow?: number;
    incomeDay?: number;
  },
) {
  // All card repayments must be funded from the simulated cash account.
  // Internal transfers conserve total debt; cash income and repayments are
  // represented as separate, auditable ledger events.
  const money = (amount: number) => Math.round(amount * 100) / 100;
  const events: Event[] = [];
  const state = new Map(cards.map((c) => [c.name, { ...c }]));
  const limit = summary(cards).limit;
  let total = Array.from(state.values()).reduce((sum, c) => sum + c.balance, 0);
  let cashBalance = Math.max(0, o.startingCash || 0);

  const emit = (
    date: string,
    type: string,
    source: string,
    destination: string,
    amount: number,
    reason: string,
    cardName: string | undefined,
    delta: number,
    totalDelta: number = delta,
    cashDelta: number = 0,
  ) => {
    const before = total;
    const cashBefore = cashBalance;
    const card = cardName ? state.get(cardName) : undefined;
    const cardBefore = card?.balance;
    if (card) card.balance = money(Math.max(0, card.balance + delta));
    total = money(Math.max(0, total + totalDelta));
    cashBalance = money(Math.max(0, cashBalance + cashDelta));
    events.push({
      date,
      type,
      source,
      destination,
      amount: money(Math.max(0, amount)),
      reason,
      before,
      after: total,
      utilBefore: limit ? (before / limit) * 100 : 0,
      utilAfter: limit ? (total / limit) * 100 : 0,
      cashBefore,
      cashAfter: cashBalance,
      ...(card
        ? {
            cardBefore,
            cardAfter: card.balance,
            cardUtilBefore: card.limit ? ((cardBefore || 0) / card.limit) * 100 : 0,
            cardUtilAfter: card.limit ? (card.balance / card.limit) * 100 : 0,
          }
        : {}),
    } as Event);
  };

  for (let month = 0; month < o.months; month++) {
    const startDate = new Date(`${o.start}T00:00:00Z`);
    const base = new Date(startDate);
    base.setUTCDate(1);
    base.setUTCMonth(base.getUTCMonth() + month);
    const year = base.getUTCFullYear();
    const monthIndex = base.getUTCMonth();
    const monthLastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    const firstDay = month === 0 ? startDate.getUTCDate() : 1;
    const iso = (day: number) =>
      new Date(Date.UTC(year, monthIndex, Math.min(day, monthLastDay)))
        .toISOString()
        .slice(0, 10);

    type Scheduled = { date: string; kind: "statement" | "dd" | "income" | "oneoff"; card?: Card };
    const scheduled: Scheduled[] = [];
    for (const card of state.values()) {
      if (card.statement) scheduled.push({ date: iso(card.statement), kind: "statement", card });
      if (card.directDebitDate) {
        if (card.directDebitDate.slice(0, 7) === iso(1).slice(0, 7)) scheduled.push({ date: card.directDebitDate, kind: "dd", card });
      } else if (card.dd) scheduled.push({ date: iso(card.dd), kind: "dd", card });
    }
    if (o.monthlyCashInflow && o.monthlyCashInflow > 0) {
      scheduled.push({ date: iso(Math.min(28, Math.max(1, o.incomeDay || 1))), kind: "income" });
    }
    if (month === 0 && o.external > 0) scheduled.push({ date: iso(firstDay), kind: "oneoff" });
    const activeSchedule = scheduled.filter(item => item.date >= iso(firstDay));
    const priority: Record<Scheduled["kind"], number> = { dd: 0, oneoff: 1, statement: 2, income: 3 };
    activeSchedule.sort((a, b) => a.date.localeCompare(b.date) || priority[a.kind] - priority[b.kind]);
    // Spending occurs on the start date in the first month, then on day 1.
    const hasCardSpending = Object.values(o.spendByCard || {}).some(amount => amount > 0);
    if (hasCardSpending) {
      for (const card of state.values()) {
        const requested = Math.max(0, o.spendByCard?.[card.name] || 0);
        const amount = Math.min(requested, Math.max(0, card.limit - card.balance));
        if (amount > 0) emit(iso(firstDay), "New spending", "User", card.name, amount, "Card-specific simulated spending", card.name, amount);
        if (requested > amount) emit(iso(firstDay), "Rejected spending", "User", card.name, requested - amount, "Insufficient available credit", undefined, 0);
      }
    } else if (o.spend > 0) {
      let remaining = o.spend;
      const ordered = Array.from(state.values()).sort(
        (a, b) => (b.limit * 0.5 - b.balance) - (a.limit * 0.5 - a.balance),
      );
      for (const card of ordered) {
        if (remaining <= 0) break;
        const room = Math.max(0, card.limit * 0.5 - card.balance);
        const amount = Math.min(remaining, room);
        if (amount > 0) {
          emit(iso(firstDay), "New spending", "User", card.name, amount, "Balanced simulated spending", card.name, amount);
          remaining -= amount;
        }
      }
      if (remaining > 0) {
        const overTargetOrder = Array.from(state.values()).sort(
          (a, b) => (b.limit - b.balance) - (a.limit - a.balance),
        );
        for (const card of overTargetOrder) {
          if (remaining <= 0) break;
          const available = Math.max(0, card.limit - card.balance);
          const amount = Math.min(remaining, available);
          if (amount > 0) {
            emit(iso(firstDay), "New spending", "User", card.name, amount, "Spend beyond 50% headroom; flagged", card.name, amount);
            remaining -= amount;
          }
        }
      }
      if (remaining > 0) {
        emit(iso(firstDay), "Rejected spending", "User", "Cards", remaining, "No available credit; rejected", undefined, 0);
      }
    }

    const paymentCards = activeSchedule.filter(item => item.kind === "dd").map(item => item.card!);
    const paymentBalanceTotal = paymentCards.reduce((sum, card) => sum + card.balance, 0);
    const repaymentPlan = new Map(paymentCards.map(card => [
      card.name,
      Math.min(card.balance, paymentBalanceTotal > 0 ? Math.floor(Math.min(paymentBalanceTotal, Math.max(0, o.payment)) * (card.balance / paymentBalanceTotal) * 100) / 100 : 0),
    ]));
    // Distribute remaining pennies without exceeding the budget or any balance.
    let remainingPaymentPennies = Math.round(Math.min(paymentBalanceTotal, Math.max(0, o.payment)) * 100) - Math.round([...repaymentPlan.values()].reduce((sum, amount) => sum + amount, 0) * 100);
    for (const card of paymentCards) {
      if (remainingPaymentPennies <= 0) break;
      const planned = repaymentPlan.get(card.name) || 0;
      if (Math.round(card.balance * 100) > Math.round(planned * 100)) { repaymentPlan.set(card.name, money(planned + .01)); remainingPaymentPennies--; }
    }

    const monthlySpending = events.filter(event => event.type === "New spending" && event.date.slice(0, 7) === iso(firstDay).slice(0, 7)).reduce((sum, event) => sum + event.amount, 0);
    if (o.fee > 0 && monthlySpending > 0) {
      const fee = Math.round(monthlySpending * o.fee) / 100;
      const chargedCard = Array.from(state.values()).find(card => card.balance > 0);
      emit(iso(firstDay), "Fee", "Transfer facility", chargedCard?.name || "Cards", fee, `Scenario fee assumption on accepted spending (not an actual balance-transfer fee)${chargedCard && chargedCard.balance + fee > chargedCard.limit ? "; exceeds credit limit — flagged" : ""}`, chargedCard?.name, fee);
    }
    for (const item of activeSchedule) {
      if (item.kind === "income") {
        emit(item.date, "Cash inflow", "External income", "Simulated bank account", o.monthlyCashInflow || 0,
          "Monthly cash added to the payment account; unused cash carries forward", undefined, 0, 0, o.monthlyCashInflow || 0);
      } else if (item.kind === "statement") {
        emit(item.date, "Statement generation", item.card!.name, "Ledger", 0, "Simulated card statement", undefined, 0);
      } else if (item.kind === "oneoff") {
        const requested = Math.max(0, o.external);
        const funded = money(Math.min(requested, total));
        if (funded > 0) {
          emit(item.date, "One-time cash funding", "External source", "Simulated bank account", funded,
            "Explicit external funds supplied for the selected one-time payment", undefined, 0, 0, funded);
          emit(item.date, "Accounting adjustment", "Simulated bank account", "Card balances", funded,
            "One-time payment applied from its explicitly modelled funding source", undefined, 0, -funded, -funded);
          const balances = Array.from(state.values());
          const balanceTotal = balances.reduce((sum, card) => sum + card.balance, 0);
          let remaining = funded;
          balances.forEach((card, index) => {
            if (remaining <= 0 || balanceTotal <= 0) return;
            const amount = index === balances.length - 1 ? money(Math.min(card.balance, remaining)) : money(Math.min(card.balance, remaining, Math.floor(funded * (card.balance / balanceTotal) * 100) / 100));
            if (amount > 0) {
              emit(item.date, "Adjustment allocation", "Accounting adjustment", card.name, amount,
                "Card-level allocation of the funded one-time payment", card.name, -amount, 0);
              remaining = money(remaining - amount);
            }
          });
          // A zero-balance final card cannot absorb rounding pennies.
          for (const card of balances) {
            const amount = money(Math.min(card.balance, remaining));
            if (amount <= 0) continue;
            emit(item.date, "Adjustment allocation", "Accounting adjustment", card.name, amount,
              "Remaining whole-penny allocation of the funded one-time payment", card.name, -amount, 0);
            remaining = money(remaining - amount);
          }
        }
      } else if (item.kind === "dd") {
        const card = item.card!;
        const requested = Math.min(card.balance, repaymentPlan.get(card.name) || 0);
        const paid = Math.min(requested, cashBalance);
        if (paid > 0) {
          emit(item.date, "Direct Debit", "Simulated bank account", card.name, paid,
            "Cash-funded simulated repayment", card.name, -paid, -paid, -paid);
        }
        if (requested > paid) {
          emit(item.date, "Unfunded Direct Debit", "Simulated bank account", card.name, requested - paid,
            "Insufficient cash available on this date; unpaid portion does not reduce debt", undefined, 0);
        }
      }
    }

    emit(iso(monthLastDay), "Cash balance", "Simulated bank account", "Next month", cashBalance,
      "Closing cash carries forward to the next month", undefined, 0);
    emit(iso(monthLastDay), "End-of-month", "Ledger", "Ledger", 0, "Roll-forward checkpoint", undefined, 0);
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

export function exportCSV(cards: Card[]) {
  const rows = [
    "Card,Provider,Limit,Balance,Statement day,Direct Debit day,APR,Utilisation",
  ];
  cards.forEach((c) =>
    rows.push(
      [
        c.name,
        c.provider,
        c.limit,
        c.balance,
        c.statement ?? "",
        c.dd ?? "",
        c.apr ?? "",
        ((c.balance / c.limit) * 100).toFixed(2) + "%",
      ]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(","),
    ),
  );
  downloadBlob(rows.join("\n"), "card-inputs.csv", "text/csv");
}
export function downloadBlob(
  content: BlobPart,
  filename: string,
  type: string,
) {
  offerExport(content, filename, type);
}
export function buildReport(cards: Card[], status: any, events: Event[] = [], adjustment = 0) {
  const s = summary(cards);
  const audit = buildAllocationAudit(cards);
  const allocationReport = `\n\nALLOCATION ILLUSTRATION (0% FEES; NOT APPLIED TO MONTHLY CYCLE)\n${audit.routes.map(r => `${r.source}: debt decreases ${formatGBP(r.sourceBefore)} to ${formatGBP(r.sourceAfter)}; ${r.destination}: debt increases ${formatGBP(r.destinationBefore)} to ${formatGBP(r.destinationAfter)}; moved ${formatGBP(r.amount)}`).join("\n")}\nAfter transfers: ${formatGBP(audit.afterTransfers)} (unchanged). Separate repayment needed: ${formatGBP(audit.repayment)}. Closing after that repayment: ${formatGBP(audit.closing)}.\n\nCARD RECONCILIATION\n${audit.results.map(r => `${r.name}: opening ${formatGBP(r.opening)} - debt moved away ${formatGBP(r.movedOut)} + debt added ${formatGBP(r.movedIn)} - repayment ${formatGBP(r.repayment)} = final ${formatGBP(r.final)} (${r.finalUtil.toFixed(2)}%).`).join("\n")}`;
  return `CREDIT CARD UTILISATION MANAGEMENT SIMULATOR\nSIMULATION ONLY\n\nEXECUTIVE SUMMARY\nTotal limit: ${formatGBP(s.limit)}\nTotal balance: ${formatGBP(s.balance)}\nUtilisation: ${s.util}%\n50% target: ${formatGBP(s.target)}\nDifference: ${formatGBP(s.diff)}\nCards above 50%: ${s.above}\n\nFEASIBILITY\n${status.label}\n${status.detail}\n\nASSUMPTIONS\nAllocation transfer fee default: 0%. Monthly scenario fee, when configured, applies to accepted spending. Interest excluded.\nExternal payment during recurring cycle: £0\nCurrent 50% gap: ${formatGBP(s.diff)}\nOne-time adjustment modelled: ${formatGBP(adjustment)}\nMissing dates are never guessed.\n\nACCOUNTING RECONCILIATION\nOpening debt + new spending + fees - simulated repayments - external payments - approved adjustments = closing debt.${allocationReport}\n\nEVENTS\n${events.map((e) => `${e.date} | ${e.type} | ${e.amount} | ${e.reason}`).join("\n")}`;
}

