import { test, expect } from '../fixtures/test';
import { totals, emi as emiOf } from '../utils/emi';
import { close } from '../utils/format';
import { expectOutputsMatchOracle } from '../utils/assertions';
import data from '../data/loans.json';

// Calculation — data-driven formula oracle (brief 3b). Matrix D1–D8 in tests/data/loans.json.

type Row = (typeof data.matrix)[number];
const months = (d: Row) => (d.unit === 'Mo' ? d.tenure : Math.round(d.tenure * 12));

test.describe('Calculation — data matrix', () => {
  data.matrix.forEach((d, i) => {
    const tc = `TC-CAL-${String(i + 1).padStart(2, '0')}`;
    test(`${tc} @regression [${d.id}] EMI and totals match formula — ${d.why}`, async ({ emi }) => {
      await emi.setLoan({ principal: d.principal, ratePct: d.annualRatePct, tenure: d.tenure, unit: d.unit as 'Yr' | 'Mo' }, d.how as 'slider' | 'type');
      const shown = await emi.displayedLoan();
      expect(shown, `inputs landed on ${d.id}`).toEqual({ principal: d.principal, ratePct: d.annualRatePct, months: months(d) });
      await expectOutputsMatchOracle(emi, { principal: d.principal, ratePct: d.annualRatePct, months: months(d) });
    });
  });
});

test.describe('Calculation — rules', () => {
  test('TC-CAL-09 @regression pie chart % = principal / total and interest / total', async ({ emi }) => {
    const pie = (await emi.readPie())!;
    const t = totals(5_000_000, 9, 240);
    expect(pie).toHaveLength(2);
    expect(close(pie[0].value, 5_000_000)).toBe(true);
    expect(close(pie[1].value, t.totalInterest)).toBe(true);
    expect(pie[0].pct).toBeCloseTo(t.principalPct, 1);
    expect(pie[1].pct).toBeCloseTo(t.interestPct, 1);
    expect(await emi.pieLabelTexts()).toEqual(['46.3%', '53.7%']);
  });

  test('TC-CAL-10 @regression pie percentages add up to 100 % across data matrix', async ({ emi }) => {
    for (const d of data.matrix) {
      await emi.setLoan({ principal: d.principal, ratePct: d.annualRatePct, tenure: d.tenure, unit: d.unit as 'Yr' | 'Mo' }, 'type');
      const pie = (await emi.readPie())!;
      const t = totals(d.principal, d.annualRatePct, months(d));
      expect.soft(pie[0].pct + pie[1].pct, `${d.id} sum`).toBeCloseTo(100, 1);
      expect.soft(Math.abs(pie[0].pct - t.principalPct), `${d.id} principal %`).toBeLessThanOrEqual(0.1);
      const labels = (await emi.pieLabelTexts()).map(s => parseFloat(s));
      expect.soft(Math.abs(labels[0] + labels[1] - 100), `${d.id} label sum`).toBeLessThanOrEqual(0.1);
    }
  });

  test('TC-CAL-11 @regression monthly amortization of first and last month', async ({ emi }) => {
    const P = 5_000_000, r = 9 / 1200, e = emiOf(P, 9, 240);
    await emi.toggleYear(0);
    await expect(emi.monthContainer(0)).toBeVisible();
    const first = (await emi.readMonths(0))[0];
    expect(close(first.interest, P * r)).toBe(true); // 37,500
    expect(close(first.principal, e - P * r)).toBe(true); // 7,486
    expect(close(first.balance, P - (e - P * r))).toBe(true); // 49,92,514
    const last = (await emi.yearRows.count()) - 1;
    await emi.toggleYear(last);
    await expect(emi.monthContainer(last)).toBeVisible();
    expect((await emi.readMonths(last)).at(-1)!.balance).toBe(0);
  });

  test('TC-CAL-12 change and revert inputs returns identical results (no drift)', async ({ emi }) => {
    const initial = await emi.readOutputs();
    await emi.setLoan({ principal: 7_500_000, ratePct: 7.5, tenure: 25 }, 'slider');
    expect((await emi.readOutputs()).emi).not.toBe(initial.emi);
    await emi.setLoan({ principal: 5_000_000, ratePct: 9, tenure: 20 }, 'type');
    expect(await emi.readOutputs()).toEqual(initial);
  });

  test('TC-CAL-13 @regression @nightly seeded random inputs agree with oracle', async ({ emi }) => {
    test.setTimeout(240_000); // 20 loans × 3 typed fields with settle waits; headed runs are slower
    const seed = Number(process.env.SEED ?? Date.now() % 1_000_000);
    test.info().annotations.push({ type: 'seed', description: `SEED=${seed} (re-run with SEED=${seed} to reproduce)` });
    let s = seed >>> 0;
    const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const count = Number(process.env.RANDOM_CASES ?? 20);
    for (let i = 0; i < count; i++) {
      const principal = (1 + Math.floor(rand() * 200)) * 100_000; // 1L … 2Cr, slider step
      const ratePct = Math.round((5 + rand() * 15) * 100) / 100; // 5 … 20, 2 dp
      const tenure = (2 + Math.floor(rand() * 59)) / 2; // 1 … 30 yr, 0.5 step
      await emi.setLoan({ principal, ratePct, tenure }, 'type');
      await expectOutputsMatchOracle(emi, { principal, ratePct, months: Math.round(tenure * 12) });
    }
  });
});
