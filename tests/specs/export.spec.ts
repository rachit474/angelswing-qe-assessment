import { test, expect } from '../fixtures/test';
import { EmiPage, type ExcelData, type TableRow } from '../pages/EmiPage';
import { totals } from '../utils/emi';
import { close } from '../utils/format';
import fs from 'fs';

// Export — brief 3d: download the Excel file and check it. The site builds it in the browser (SheetJS):
// one sheet, inputs + summary block, then one row per month.

const EXPECTED_HEADER = ['Month #', 'Month & Year', 'Principal (A)', 'Interest (B)', 'Total Monthly Payment (A + B)', 'Outstanding Balance', 'Loan Paid To Date (%)'];

/** Group the Excel monthly rows ("Oct-2026") by calendar year and compare with the UI table. */
function expectExcelMatchesTable(x: ExcelData, table: TableRow[]) {
  const byYear = new Map<string, { principal: number; interest: number; total: number; balance: number; n: number }>();
  for (const m of x.months) {
    const year = m.monthYear.split('-').pop()!;
    const y = byYear.get(year) ?? { principal: 0, interest: 0, total: 0, balance: 0, n: 0 };
    y.principal += m.principal; y.interest += m.interest; y.total += m.total; y.balance = m.balance; y.n++;
    byYear.set(year, y);
  }
  expect([...byYear.keys()], 'Excel years = table years').toEqual(table.map(r => r.year));
  for (const r of table) {
    const y = byYear.get(r.year)!;
    const tol = Math.ceil(y.n / 2) + 1; // Excel rounds each month to the rupee
    expect.soft(Math.abs(y.principal - r.principal), `${r.year} principal excel=${y.principal} ui=${r.principal}`).toBeLessThanOrEqual(tol);
    expect.soft(Math.abs(y.interest - r.interest), `${r.year} interest excel=${y.interest} ui=${r.interest}`).toBeLessThanOrEqual(tol);
    expect.soft(Math.abs(y.total - r.total), `${r.year} total excel=${y.total} ui=${r.total}`).toBeLessThanOrEqual(tol);
    expect.soft(close(y.balance, r.balance), `${r.year} year-end balance excel=${y.balance} ui=${r.balance}`).toBe(true);
  }
}

test.describe('Export', () => {
  test('TC-EXP-01 @regression Download Excel produces a non-empty spreadsheet', async ({ emi }) => {
    const [download] = await Promise.all([emi.page.waitForEvent('download'), emi.excelButton.click()]);
    expect(download.suggestedFilename()).toMatch(/\.xlsx?$/i);
    const path = (await download.path())!;
    expect(fs.statSync(path).size).toBeGreaterThan(0);
    const x = await EmiPage.parseExcel(download);
    expect(x.sheetNames.length).toBeGreaterThanOrEqual(1);
    expect(x.months.length).toBe(240);
    test.info().annotations.push({ type: 'excel', description: `${x.filename} · sheet "${x.sheetNames[0]}" · ${x.rows.length} rows` });
  });

  test('TC-EXP-02 @regression Excel inputs and EMI equal the UI', async ({ emi }) => {
    const ui = await emi.readOutputs();
    const x = await emi.downloadExcel();
    expect(x.inputs.amountLabel).toBe('Home Loan Amount');
    expect(x.inputs).toMatchObject({ amount: 5_000_000, tenureMonths: 240 });
    expect(x.inputs.ratePct).toBeCloseTo(9, 6);
    expect(close(x.summary.emi, ui.emi)).toBe(true);
    expect(close(x.summary.totalInterest, ui.totalInterest)).toBe(true);
    expect(close(x.summary.totalPayment, ui.totalPayment)).toBe(true);
  });

  test('TC-EXP-03 @regression Excel schedule rows equal UI table', async ({ emi }) => {
    const table = await emi.readTable();
    const x = await emi.downloadExcel();
    expect(x.months.map(m => m.n)).toEqual(Array.from({ length: 240 }, (_, i) => i + 1));
    expectExcelMatchesTable(x, table);
    expect(x.months.at(-1)!.balance).toBe(0);
    expect(x.months.at(-1)!.paidPct).toBe(100);
  });

  test('TC-EXP-04 Excel has correct headers and no error or empty cells', async ({ emi }) => {
    const x = await emi.downloadExcel();
    expect(x.header).toEqual(EXPECTED_HEADER);
    const bad = x.rows.flat().filter(v => typeof v === 'string' && /^#(VALUE|REF|DIV\/0|N\/A|NAME|NUM|NULL)|NaN|Infinity/.test(v));
    expect(bad, 'error values in sheet').toEqual([]);
    for (const m of x.months) {
      const vals = [m.principal, m.interest, m.total, m.balance, m.paidPct];
      expect.soft(vals.every(Number.isFinite) && m.monthYear.length > 0, `month ${m.n} complete`).toBe(true);
    }
  });

  test('TC-EXP-05 @regression Excel reflects inputs changed via sliders', async ({ emi }) => {
    await emi.setLoan({ principal: 7_500_000, ratePct: 7.5, tenure: 25 }, 'slider');
    const exp = totals(7_500_000, 7.5, 300);
    const table = await emi.readTable();
    const x = await emi.downloadExcel();
    expect(x.inputs).toMatchObject({ amount: 7_500_000, tenureMonths: 300 });
    expect(x.inputs.ratePct).toBeCloseTo(7.5, 6);
    expect(close(x.summary.emi, exp.emiRounded)).toBe(true);
    expect(close(x.summary.totalPayment, exp.totalPayment, 2)).toBe(true);
    expect(x.months).toHaveLength(300);
    expectExcelMatchesTable(x, table);
  });

  test('TC-EXP-06 Download PDF produces a non-empty PDF', async ({ emi }) => {
    const pdf = await emi.downloadPdf();
    expect(pdf.filename).toMatch(/\.pdf$/i);
    expect(pdf.bytes.length).toBeGreaterThan(1_000);
    expect(pdf.bytes.subarray(0, 4).toString()).toBe('%PDF');
  });
});
