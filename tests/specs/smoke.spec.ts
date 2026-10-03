import { test, expect } from '../fixtures/test';
import { totals, close } from '../utils/emi';

// Environment check (test-environment-setup): page opens with ads blocked, defaults load,
// EMI matches the oracle, both charts render and the schedule table is present.

test('@smoke calculator loads with defaults and a correct EMI', async ({ emi }) => {
  expect(await emi.inputValue('amount')).toBe(5_000_000);
  expect(await emi.inputValue('rate')).toBe(9);
  expect(await emi.inputValue('tenure')).toBe(20);

  const ui = await emi.readOutputs();
  const exp = totals(5_000_000, 9, await emi.tenureMonths());
  expect(close(ui.emi, exp.emiRounded), `EMI ui=${ui.emi} exp=${exp.emiRounded}`).toBe(true);
  expect(close(ui.totalPayment, exp.totalPayment, 2)).toBe(true);
  expect(close(ui.totalInterest, exp.totalInterest, 2)).toBe(true);

  expect(await emi.readPie()).toHaveLength(2);
  const chart = await emi.readBarChart();
  expect(chart?.map(s => s.name).sort()).toEqual(['Balance', 'Interest', 'Principal']);
  await expect(emi.yearRows.first()).toBeAttached();
});
