import { test, expect } from '../fixtures/test';
import { totals, emi as emiOf } from '../utils/emi';
import { close } from '../utils/format';
import { expectTableMatchesOracle, monthsPerCalendarYear, oracleScheduleFromPage } from '../utils/assertions';

// Schedule table — year-wise amortization.

const E = emiOf(5_000_000, 9, 240);

test.describe('Schedule table', () => {
  test('TC-SCH-01 schedule table has the required columns', async ({ emi }) => {
    // header cells contain a line break ("Principal<br>(A)"), so compare without whitespace
    const headers = (await emi.tableHeaders()).map(h => h.replace(/\s+/g, ''));
    for (const h of ['Year', 'Principal (A)', 'Interest (B)', 'Total Payment (A + B)', 'Balance', 'Loan Paid To Date']) {
      expect.soft(headers, `header "${h}"`).toContain(h.replace(/\s+/g, ''));
    }
  });

  test('TC-SCH-02 @regression each row: Total Payment = Principal + Interest', async ({ emi }) => {
    for (const r of await emi.readTable()) {
      expect.soft(close(r.principal + r.interest, r.total), `${r.year}: ${r.principal} + ${r.interest} vs ${r.total}`).toBe(true);
    }
  });

  test('TC-SCH-03 @regression balance decreases to ₹0 and Loan Paid reaches 100 %', async ({ emi }) => {
    const rows = await emi.readTable();
    for (let i = 1; i < rows.length; i++) expect.soft(rows[i].balance, `${rows[i].year} balance decreasing`).toBeLessThan(rows[i - 1].balance);
    for (const r of rows) expect.soft(close(r.loanPaidPct, ((5_000_000 - r.balance) / 5_000_000) * 100, 0.01), `${r.year} paid %`).toBe(true);
    expect(rows.at(-1)!.balance).toBe(0);
    expect(rows.at(-1)!.loanPaidPct).toBe(100);
  });

  test('TC-SCH-04 @regression column sums equal principal and total interest', async ({ emi }) => {
    const rows = await emi.readTable();
    const sumP = rows.reduce((s, r) => s + r.principal, 0);
    const sumI = rows.reduce((s, r) => s + r.interest, 0);
    const ui = await emi.readOutputs();
    expect(Math.abs(sumP - 5_000_000)).toBeLessThanOrEqual(rows.length);
    expect(Math.abs(sumI - ui.totalInterest)).toBeLessThanOrEqual(rows.length);
  });

  test('TC-SCH-05 @regression first and last calendar years are partial per start month', async ({ emi }) => {
    const start = await emi.startMonth();
    const perYear = monthsPerCalendarYear(start.month, 240);
    const rows = await emi.readTable();
    expect(rows).toHaveLength(perYear.length);
    rows.forEach((r, i) => {
      expect.soft(Math.abs(r.total - perYear[i] * E), `${r.year}: ${perYear[i]} EMIs ≈ ${Math.round(perYear[i] * E)}, ui ${r.total}`).toBeLessThanOrEqual(2);
    });
  });

  test('TC-SCH-06 number of year rows matches years spanned', async ({ emi }) => {
    const start = await emi.startMonth();
    expect(await emi.yearRows.count()).toBe(monthsPerCalendarYear(start.month, 240).length);
    await emi.setStartMonth(start.year + 1, 'Jan');
    expect(await emi.yearRows.count()).toBe(20);
  });

  test('TC-SCH-07 expanding a year shows months that add up to the year', async ({ emi }) => {
    const start = await emi.startMonth();
    const year = (await emi.readTable())[0];
    await expect(emi.monthContainer(0)).toBeHidden();
    await emi.toggleYear(0);
    await expect(emi.monthContainer(0)).toBeVisible();
    const months = await emi.readMonths(0);
    expect(months).toHaveLength(12 - start.month);
    for (const m of months) expect.soft(close(m.total, E), `${m.month} EMI ${m.total}`).toBe(true);
    const sum = (k: 'principal' | 'interest' | 'total') => months.reduce((s, m) => s + m[k], 0);
    expect(Math.abs(sum('principal') - year.principal)).toBeLessThanOrEqual(months.length);
    expect(Math.abs(sum('interest') - year.interest)).toBeLessThanOrEqual(months.length);
    expect(close(months.at(-1)!.balance, year.balance)).toBe(true);
  });

  for (const l of [
    { id: 'D1', principal: 5_000_000, ratePct: 9, tenure: 20 },
    { id: 'D4', principal: 2_500_000, ratePct: 8.65, tenure: 15 },
    { id: 'D6', principal: 7_500_000, ratePct: 7.5, tenure: 25 },
  ]) {
    test(`TC-SCH-08 @regression every year row equals the oracle amortization schedule [${l.id}]`, async ({ emi }) => {
      if (l.id !== 'D1') await emi.setLoan(l, 'type');
      expectTableMatchesOracle(await emi.readTable(), await oracleScheduleFromPage(emi));
    });
  }

  test('TC-SCH-09 financial-year grouping keeps totals', async ({ emi }) => {
    const start = await emi.startMonth();
    const cal = await emi.readTable();
    await emi.selectYearFormat('financial');
    await expect(emi.yearRows.first().locator('td').first()).toHaveText(/^FY\d{2}$/);
    const fy = await emi.readTable();
    const firstFyMonths = start.month >= 3 ? 15 - start.month : 3 - start.month; // months until March
    expect(Math.abs(fy[0].total - firstFyMonths * E)).toBeLessThanOrEqual(2);
    const sum = (rows: typeof cal, k: 'principal' | 'interest') => rows.reduce((s, r) => s + r[k], 0);
    expect(Math.abs(sum(fy, 'principal') - sum(cal, 'principal'))).toBeLessThanOrEqual(cal.length + fy.length);
    expect(Math.abs(sum(fy, 'interest') - sum(cal, 'interest'))).toBeLessThanOrEqual(cal.length + fy.length);
    expectTableMatchesOracle(fy, await oracleScheduleFromPage(emi, 'financial'));
  });

  test('TC-SCH-10 short month-mode loan schedule closes to zero', async ({ emi }) => {
    await emi.setLoan({ principal: 1_000_000, ratePct: 12, tenure: 6, unit: 'Mo' });
    const rows = await emi.readTable();
    expect(rows.length).toBeGreaterThanOrEqual(1);
    expect(rows.length).toBeLessThanOrEqual(2);
    expect(Math.abs(rows.reduce((s, r) => s + r.principal, 0) - 1_000_000)).toBeLessThanOrEqual(rows.length);
    expect(rows.at(-1)!.balance).toBe(0);
    expect(rows.at(-1)!.loanPaidPct).toBe(100);
    expect(close((await emi.readOutputs()).totalPayment, totals(1_000_000, 12, 6).totalPayment, 2)).toBe(true);
  });
});
