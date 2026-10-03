// Formula oracle for the EMI Calculator. No Playwright dependency — unit-tested in tests/unit.
// EMI = P·r·(1+r)^n / ((1+r)^n − 1), r = annual% / 12 / 100, n = months.

export interface LoanInput {
  principal: number;
  annualRatePct: number;
  tenureMonths: number;
  startYear: number; // calendar year of the first EMI
  startMonth: number; // 0 = Jan … 11 = Dec
}

export interface YearRow {
  year: number | string; // 2026 (calendar) or "FY27" (financial year)
  principal: number;
  interest: number;
  total: number;
  balance: number;
  loanPaidPct: number;
  months: number;
}

/** Unrounded monthly EMI. */
export function emi(principal: number, annualRatePct: number, months: number): number {
  if (months <= 0 || principal <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

export function totals(principal: number, annualRatePct: number, months: number) {
  const e = emi(principal, annualRatePct, months);
  const totalPayment = e * months;
  return {
    emi: e,
    emiRounded: Math.round(e),
    totalPayment,
    totalInterest: totalPayment - principal,
    principalPct: totalPayment ? (principal / totalPayment) * 100 : 0,
    interestPct: totalPayment ? ((totalPayment - principal) / totalPayment) * 100 : 0,
  };
}

/**
 * Month-by-month amortization grouped by calendar year (default) or Indian financial year (Apr–Mar),
 * matching the site's year-wise table.
 */
export function yearlySchedule(i: LoanInput, grouping: 'calendar' | 'financial' = 'calendar'): YearRow[] {
  const r = i.annualRatePct / 12 / 100;
  const e = emi(i.principal, i.annualRatePct, i.tenureMonths);
  let balance = i.principal;
  const byKey = new Map<string, YearRow>();

  for (let m = 0; m < i.tenureMonths; m++) {
    const monthIndex = i.startMonth + m;
    const year = i.startYear + Math.floor(monthIndex / 12);
    const month = monthIndex % 12;
    const key =
      grouping === 'calendar' ? String(year) : `FY${String((month >= 3 ? year + 1 : year) % 100).padStart(2, '0')}`;

    const interest = balance * r;
    let principalPart = e - interest;
    if (m === i.tenureMonths - 1) principalPart = balance; // close out rounding drift
    balance = Math.max(0, balance - principalPart);

    const row = byKey.get(key) ?? {
      year: grouping === 'calendar' ? year : key,
      principal: 0, interest: 0, total: 0, balance: 0, loanPaidPct: 0, months: 0,
    };
    row.principal += principalPart;
    row.interest += interest;
    row.total += principalPart + interest;
    row.balance = balance;
    row.loanPaidPct = ((i.principal - balance) / i.principal) * 100;
    row.months += 1;
    byKey.set(key, row);
  }
  return [...byKey.values()];
}

export { parseINR, close } from './format';
