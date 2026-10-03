import { expect } from '@playwright/test';
import type { EmiPage, TableRow } from '../pages/EmiPage';
import { totals, yearlySchedule, type YearRow } from './emi';
import { close } from './format';

export interface Loan { principal: number; ratePct: number; months: number }

/** Absolute tolerance, widened relatively for very large values (beyond safe integer precision). */
function tol(base: number, value: number): number {
  return Math.max(base, Math.abs(value) * 1e-9);
}

/** Summary outputs (EMI ±₹1, totals ±₹2) equal the oracle for `loan` (default: the inputs as displayed). */
export async function expectOutputsMatchOracle(emi: EmiPage, loan?: Loan): Promise<void> {
  // The page recalculates a moment after input; retry for up to 3 s before judging (no effect when already correct).
  const matches = async () => {
    const l = loan ?? (await emi.displayedLoan());
    const ui = await emi.readOutputs();
    const e = totals(l.principal, l.ratePct, l.months);
    return close(ui.emi, e.emiRounded, tol(1, e.emi)) && close(ui.totalPayment, e.totalPayment, tol(2, e.totalPayment))
      && close(ui.totalInterest, e.totalInterest, tol(2, e.totalInterest));
  };
  await expect.poll(matches, { timeout: 3_000, intervals: [100, 200, 300, 500] }).toBe(true).catch(() => undefined);
  const l = loan ?? (await emi.displayedLoan());
  const ui = await emi.readOutputs();
  const exp = totals(l.principal, l.ratePct, l.months);
  const ctx = `P=${l.principal} r=${l.ratePct}% n=${l.months}m`;
  expect.soft(close(ui.emi, exp.emiRounded, tol(1, exp.emi)), `EMI ui=${ui.emi} exp=${exp.emiRounded} (${ctx})`).toBe(true);
  expect.soft(close(ui.totalPayment, exp.totalPayment, tol(2, exp.totalPayment)), `Total payment ui=${ui.totalPayment} exp=${Math.round(exp.totalPayment)} (${ctx})`).toBe(true);
  expect.soft(close(ui.totalInterest, exp.totalInterest, tol(2, exp.totalInterest)), `Total interest ui=${ui.totalInterest} exp=${Math.round(exp.totalInterest)} (${ctx})`).toBe(true);
}

/** Never NaN / Infinity / blank / negative in the three outputs or the three input boxes. */
export async function expectSaneState(emi: EmiPage): Promise<void> {
  const o = await emi.readOutputs();
  for (const [k, v] of Object.entries(o)) {
    expect.soft(Number.isFinite(v), `${k} is a finite number (got ${v})`).toBe(true);
    expect.soft(v >= 0, `${k} is not negative (got ${v})`).toBe(true);
  }
  const texts = await emi.readOutputTexts();
  for (const [k, t] of Object.entries(texts)) {
    expect.soft(t, `${k} text`).not.toMatch(/NaN|Infinity|undefined/i);
  }
  for (const key of ['amount', 'rate', 'tenure'] as const) {
    const t = await emi.inputText(key);
    expect.soft(Number.isFinite(Number(t.replace(/,/g, ''))) && t.trim() !== '', `${key} box shows a number (got "${t}")`).toBe(true);
  }
}

/** Outputs are sane AND consistent with whatever the input boxes now display. */
export async function expectConsistentWithDisplayedInputs(emi: EmiPage): Promise<void> {
  await expectSaneState(emi);
  await expectOutputsMatchOracle(emi);
}

/** Oracle schedule for the inputs and start month currently shown on the page. */
export async function oracleScheduleFromPage(emi: EmiPage, grouping: 'calendar' | 'financial' = 'calendar'): Promise<YearRow[]> {
  const l = await emi.displayedLoan();
  const start = await emi.startMonth();
  return yearlySchedule({ principal: l.principal, annualRatePct: l.ratePct, tenureMonths: l.months, startYear: start.year, startMonth: start.month }, grouping);
}

/** Every year row equals the oracle (money ±₹1, paid % ±0.01). */
export function expectTableMatchesOracle(table: TableRow[], oracle: YearRow[]): void {
  expect(table.map(r => r.year), 'year labels').toEqual(oracle.map(r => String(r.year)));
  table.forEach((row, i) => {
    const o = oracle[i];
    expect.soft(close(row.principal, o.principal), `${row.year} principal ui=${row.principal} exp=${o.principal.toFixed(0)}`).toBe(true);
    expect.soft(close(row.interest, o.interest), `${row.year} interest ui=${row.interest} exp=${o.interest.toFixed(0)}`).toBe(true);
    expect.soft(close(row.total, o.total), `${row.year} total ui=${row.total} exp=${o.total.toFixed(0)}`).toBe(true);
    expect.soft(close(row.balance, o.balance), `${row.year} balance ui=${row.balance} exp=${o.balance.toFixed(0)}`).toBe(true);
    expect.soft(close(row.loanPaidPct, Number(o.loanPaidPct.toFixed(2)), 0.01), `${row.year} paid % ui=${row.loanPaidPct} exp=${o.loanPaidPct.toFixed(2)}`).toBe(true);
  });
}

type Chart = Array<{ name: string; points: Array<{ x: string; y: number }> }>;

export function series(chart: Chart | null, name: 'Principal' | 'Interest' | 'Balance') {
  expect(chart, 'year-wise chart found').not.toBeNull();
  const s = chart!.find(x => x.name.toLowerCase() === name.toLowerCase());
  expect(s, `series ${name} present`).toBeDefined();
  return s!.points;
}

/** Chart categories and Principal / Interest / Balance per year equal the table (±₹1). */
export function expectChartMatchesTable(chart: Chart | null, table: TableRow[], which: Array<'Principal' | 'Interest' | 'Balance'> = ['Principal', 'Interest', 'Balance']): void {
  const key = { Principal: 'principal', Interest: 'interest', Balance: 'balance' } as const;
  for (const name of which) {
    const pts = series(chart, name);
    expect(pts.map(p => p.x), `${name} categories = table years`).toEqual(table.map(r => r.year));
    table.forEach((row, i) => {
      expect.soft(close(pts[i].y, row[key[name]]), `${row.year} ${name} chart=${pts[i].y} table=${row[key[name]]}`).toBe(true);
    });
  }
}

/** Months spanned in each calendar year for a loan starting at startMonth (0-based). */
export function monthsPerCalendarYear(startMonth: number, months: number): number[] {
  const out: number[] = [];
  let m = startMonth, left = months;
  while (left > 0) {
    const inYear = Math.min(12 - m, left);
    out.push(inYear);
    left -= inYear;
    m = 0;
  }
  return out;
}
