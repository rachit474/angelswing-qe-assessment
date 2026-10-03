import { test, expect } from '../fixtures/test';
import { totals } from '../utils/emi';
import { formatINR } from '../utils/format';
import { expectOutputsMatchOracle } from '../utils/assertions';

// Functional — docs/03-test-cases.md §Functional. TC-FUN-17 is manual.

test.describe('Functional', () => {
  test('TC-FUN-01 @smoke @regression default values and outputs on page load', async ({ emi }) => {
    expect(await emi.inputText('amount')).toBe('50,00,000');
    expect(await emi.inputValue('rate')).toBe(9);
    expect(await emi.inputValue('tenure')).toBe(20);
    expect(await emi.tenureUnit()).toBe('Yr');
    const ui = await emi.readOutputs();
    expect(ui).toEqual({ emi: 44_986, totalInterest: 5_796_711, totalPayment: 10_796_711 }); // brief screenshot
  });

  test('TC-FUN-02 @regression loan amount slider drag updates text box and outputs', async ({ emi }) => {
    expect(await emi.setBySlider('amount', 7_500_000)).toBe(7_500_000);
    expect(await emi.inputText('amount')).toBe('75,00,000');
    await expectOutputsMatchOracle(emi, { principal: 7_500_000, ratePct: 9, months: 240 });
  });

  test('TC-FUN-03 amount slider moves in ₹1,00,000 steps with keyboard', async ({ emi }) => {
    const before = await emi.emi.innerText();
    await emi.pressSliderKey('amount', 'ArrowRight');
    await expect(emi.input('amount')).toHaveValue('51,00,000');
    await emi.waitForEmiChange(before);
    await emi.pressSliderKey('amount', 'ArrowLeft', 2);
    await expect(emi.input('amount')).toHaveValue('49,00,000');
    await expectOutputsMatchOracle(emi, { principal: 4_900_000, ratePct: 9, months: 240 });
  });

  test('TC-FUN-04 typing a loan amount moves the slider', async ({ emi }) => {
    await emi.setByTyping('amount', 10_000_000);
    await expect(emi.input('amount')).toHaveValue('1,00,00,000');
    expect(await emi.handlePosition('amount')).toBeCloseTo(0.5, 1);
    await expectOutputsMatchOracle(emi, { principal: 10_000_000, ratePct: 9, months: 240 });
  });

  test('TC-FUN-05 @regression interest slider drag updates text box and outputs', async ({ emi }) => {
    expect(await emi.setBySlider('rate', 12.5)).toBe(12.5);
    await expectOutputsMatchOracle(emi, { principal: 5_000_000, ratePct: 12.5, months: 240 });
  });

  test('TC-FUN-06 decimal interest typed is used unrounded in calculation', async ({ emi }) => {
    await emi.setByTyping('rate', 8.65);
    await expect(emi.input('rate')).toHaveValue('8.65');
    await expectOutputsMatchOracle(emi, { principal: 5_000_000, ratePct: 8.65, months: 240 });
    const ui = await emi.readOutputs();
    expect(ui.emi, 'not rounded to the 8.75 slider step').not.toBe(totals(5_000_000, 8.75, 240).emiRounded);
  });

  test('TC-FUN-07 typing an interest rate moves the slider', async ({ emi }) => {
    await emi.setByTyping('rate', 15);
    expect(await emi.handlePosition('rate')).toBeCloseTo((15 - 5) / 15, 1);
    await expectOutputsMatchOracle(emi, { principal: 5_000_000, ratePct: 15, months: 240 });
  });

  test('TC-FUN-08 @regression tenure slider drag updates text box and outputs', async ({ emi }) => {
    expect(await emi.setBySlider('tenure', 25)).toBe(25);
    await expectOutputsMatchOracle(emi, { principal: 5_000_000, ratePct: 9, months: 300 });
  });

  test('TC-FUN-09 typing a tenure moves the slider', async ({ emi }) => {
    await emi.setByTyping('tenure', 10);
    expect(await emi.handlePosition('tenure')).toBeCloseTo(10 / 30, 1);
    await expectOutputsMatchOracle(emi, { principal: 5_000_000, ratePct: 9, months: 120 });
  });

  test('TC-FUN-10 @regression Yr → Mo toggle converts tenure and rescales slider', async ({ emi }) => {
    const before = await emi.readOutputs();
    await emi.selectTenureUnit('Mo');
    await expect(emi.input('tenure')).toHaveValue('240');
    const ticks = (await emi.tenureTicks().innerText()).replace(/\s+/g, ' ');
    for (const t of ['0', '60', '120', '180', '240', '300', '360']) expect.soft(ticks).toContain(t);
    expect(await emi.readOutputs(), 'EMI unchanged by unit switch').toEqual(before);
  });

  test('TC-FUN-11 Mo → Yr toggle converts back without drift', async ({ emi }) => {
    for (let i = 0; i < 3; i++) {
      await emi.selectTenureUnit('Mo');
      await expect(emi.input('tenure')).toHaveValue('240');
      await emi.selectTenureUnit('Yr');
      await expect(emi.input('tenure')).toHaveValue('20');
    }
    expect((await emi.readOutputs()).emi).toBe(44_986);
  });

  test('TC-FUN-12 @regression tenure typed in months is calculated in months', async ({ emi }) => {
    await emi.setLoan({ principal: 1_000_000, ratePct: 12, tenure: 6, unit: 'Mo' });
    expect(await emi.tenureMonths()).toBe(6);
    await expectOutputsMatchOracle(emi, { principal: 1_000_000, ratePct: 12, months: 6 });
  });

  test('TC-FUN-13 all outputs refresh on change with no reload or button', async ({ emi, page }) => {
    let navigations = 0;
    page.on('framenavigated', f => { if (f === page.mainFrame()) navigations++; });
    const snap = async () => ({
      out: await emi.readOutputs(),
      pie: (await emi.readPie())![0].pct,
      bar: (await emi.readBarChart())!.find(s => s.name === 'Principal')!.points[1].y,
      row: (await emi.readTable())[1].principal,
    });
    let prev = await snap();
    for (const key of ['amount', 'rate', 'tenure'] as const) {
      const t0 = Date.now();
      await emi.pressSliderKey(key, 'ArrowRight', 2);
      await expect.poll(async () => (await emi.readOutputs()).emi, { timeout: 2_000 }).not.toBe(prev.out.emi);
      const now = await snap();
      expect.soft(now.pie, `${key}: pie updated`).not.toBe(prev.pie);
      expect.soft(now.bar, `${key}: chart updated`).not.toBe(prev.bar);
      expect.soft(now.row, `${key}: table updated`).not.toBe(prev.row);
      test.info().annotations.push({ type: 'recalc-ms', description: `${key}: ${Date.now() - t0} ms incl. key presses` });
      prev = now;
    }
    expect(navigations, 'no page reload').toBe(0);
    await expectOutputsMatchOracle(emi);
  });

  test('TC-FUN-14 changing schedule start month regenerates schedule', async ({ emi }) => {
    const start = await emi.startMonth();
    const year = start.year + 1;
    await emi.setStartMonth(year, 'Jan');
    const table = await emi.readTable();
    const e = totals(5_000_000, 9, 240).emi;
    expect(table[0].year).toBe(String(year));
    expect(Math.abs(table[0].total - 12 * e)).toBeLessThanOrEqual(2);
    expect(table).toHaveLength(20);
    expect(table.at(-1)!.year).toBe(String(year + 19));
    expect(table.at(-1)!.balance).toBe(0);
  });

  test('TC-FUN-15 Personal Loan tab loads its own defaults', async ({ emi }) => {
    await emi.selectLoanTab('Personal Loan');
    await expect(emi.amountLabel()).toHaveText(/Personal Loan Amount/);
    expect(await emi.inputText('amount')).toBe(formatINR(750_000));
    expect(await emi.inputValue('rate')).toBe(11);
    expect(await emi.inputValue('tenure')).toBe(3);
    await expectOutputsMatchOracle(emi, { principal: 750_000, ratePct: 11, months: 36 });
  });

  test('TC-FUN-16 Car Loan tab loads its own defaults', async ({ emi, page }) => {
    await emi.selectLoanTab('Car Loan');
    await expect(emi.amountLabel()).toHaveText(/Car Loan Amount/);
    expect(await emi.inputText('amount')).toBe(formatINR(400_000));
    expect(await emi.inputValue('rate')).toBe(8.5);
    expect(await emi.inputValue('tenure')).toBe(5);
    // oracle is for EMI in arrears; record the scheme in use
    const arrears = await page.locator('#emiarrears').isChecked();
    test.info().annotations.push({ type: 'emi-scheme', description: arrears ? 'EMI in Arrears' : 'EMI in Advance' });
    if (arrears) await expectOutputsMatchOracle(emi, { principal: 400_000, ratePct: 8.5, months: 60 });
  });
});
