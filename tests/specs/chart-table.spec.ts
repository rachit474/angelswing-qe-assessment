import { test, expect } from '../fixtures/test';
import { close, parseINR } from '../utils/format';
import { expectChartMatchesTable, expectTableMatchesOracle, oracleScheduleFromPage, series } from '../utils/assertions';

// Chart ↔ Table — brief 3c: year-wise chart values equal the schedule table.

test.describe('Chart ↔ Table', () => {
  test('TC-CHT-01 @regression chart categories equal table year rows', async ({ emi }) => {
    const table = await emi.readTable();
    const cats = await emi.chartCategories();
    expect(cats).toEqual(table.map(r => r.year));
    const start = await emi.startMonth();
    const span = Math.floor((start.month + 240 - 1) / 12) + 1;
    expect(table).toHaveLength(span); // 21 for an Oct start, 20 for Jan
  });

  test('TC-CHT-02 @regression chart Principal equals table Principal for every year', async ({ emi }) => {
    expectChartMatchesTable(await emi.readBarChart(), await emi.readTable(), ['Principal']);
  });

  test('TC-CHT-03 @regression chart Interest equals table Interest for every year', async ({ emi }) => {
    expectChartMatchesTable(await emi.readBarChart(), await emi.readTable(), ['Interest']);
  });

  test('TC-CHT-04 @regression chart Balance equals table Balance for every year', async ({ emi }) => {
    const chart = await emi.readBarChart();
    expectChartMatchesTable(chart, await emi.readTable(), ['Balance']);
    expect(series(chart, 'Balance').at(-1)!.y).toBe(0);
  });

  test('TC-CHT-05 @regression chart and table stay in sync after slider changes', async ({ emi }) => {
    for (const l of [
      { principal: 7_500_000, ratePct: 7.5, tenure: 25 }, // D6
      { principal: 20_000_000, ratePct: 20, tenure: 30 }, // D3
    ]) {
      await test.step(`${l.principal} / ${l.ratePct}% / ${l.tenure} yr via sliders`, async () => {
        await emi.setLoan(l, 'slider');
        expect(await emi.displayedLoan()).toEqual({ principal: l.principal, ratePct: l.ratePct, months: l.tenure * 12 });
        const table = await emi.readTable();
        expectChartMatchesTable(await emi.readBarChart(), table);
        expectTableMatchesOracle(table, await oracleScheduleFromPage(emi));
      });
    }
  });

  test('TC-CHT-06 financial-year mode: chart labels equal table labels', async ({ emi }) => {
    await emi.selectYearFormat('financial');
    await expect(emi.yearRows.first().locator('td').first()).toHaveText(/^FY\d{2}$/);
    const table = await emi.readTable();
    expect(await emi.chartCategories()).toEqual(table.map(r => r.year));
    expectChartMatchesTable(await emi.readBarChart(), table);
  });

  test('TC-CHT-07 hover tooltip shows year and ₹ values matching table', async ({ emi }) => {
    const row = (await emi.readTable())[2];
    const tip = await emi.hoverBar(2, 'Principal');
    expect(tip).toContain(row.year);
    const numbers = (tip.match(/\d[\d,]*(\.\d+)?/g) ?? []).map(parseINR);
    expect(numbers.some(n => close(n, row.principal)), `tooltip "${tip}" contains principal ${row.principal}`).toBe(true);
  });
});
