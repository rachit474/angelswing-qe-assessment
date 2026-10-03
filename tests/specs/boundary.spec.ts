import { test, expect } from '../fixtures/test';
import { expectConsistentWithDisplayedInputs, expectOutputsMatchOracle, expectSaneState } from '../utils/assertions';

// Boundary value analysis — min, min+step, max−step, max per input (slider keyboard Home/End/arrows),
// plus typed values where the slider cannot reach (observed 2026-10-03: tenure slider stops at 1 yr).

const base = { principal: 5_000_000, ratePct: 9, months: 240 };

test.describe('Boundary — loan amount', () => {
  test('TC-BVA-01 amount at minimum (0)', async ({ emi }) => {
    await emi.pressSliderKey('amount', 'Home');
    await expect(emi.input('amount')).toHaveValue('0');
    await expectSaneState(emi);
    expect(await emi.readOutputs()).toEqual({ emi: 0, totalInterest: 0, totalPayment: 0 });
  });

  test('TC-BVA-02 @regression amount at min + step (1,00,000)', async ({ emi }) => {
    await emi.pressSliderKey('amount', 'Home');
    await emi.pressSliderKey('amount', 'ArrowRight');
    await expect(emi.input('amount')).toHaveValue('1,00,000');
    await expectOutputsMatchOracle(emi, { ...base, principal: 100_000 });
  });

  test('TC-BVA-03 @regression amount at max − step (1,99,00,000)', async ({ emi }) => {
    await emi.pressSliderKey('amount', 'End');
    await emi.pressSliderKey('amount', 'ArrowLeft');
    await expect(emi.input('amount')).toHaveValue('1,99,00,000');
    await expectOutputsMatchOracle(emi, { ...base, principal: 19_900_000 });
  });

  test('TC-BVA-04 @regression amount at maximum (2,00,00,000)', async ({ emi }) => {
    await emi.pressSliderKey('amount', 'End');
    await expect(emi.input('amount')).toHaveValue('2,00,00,000');
    expect(await emi.handlePosition('amount')).toBeCloseTo(1, 1);
    await expectOutputsMatchOracle(emi, { ...base, principal: 20_000_000 });
  });
});

test.describe('Boundary — interest rate', () => {
  test('TC-BVA-05 @regression interest at minimum (5 %)', async ({ emi }) => {
    await emi.pressSliderKey('rate', 'Home');
    expect(await emi.inputValue('rate')).toBe(5);
    expect(await emi.handlePosition('rate')).toBeCloseTo(0, 1);
    await expectOutputsMatchOracle(emi, { ...base, ratePct: 5 });
  });

  test('TC-BVA-06 @regression interest at min + step (5.25 %)', async ({ emi }) => {
    await emi.pressSliderKey('rate', 'Home');
    await emi.pressSliderKey('rate', 'ArrowRight');
    expect(await emi.inputValue('rate')).toBe(5.25);
    await expectOutputsMatchOracle(emi, { ...base, ratePct: 5.25 });
  });

  test('TC-BVA-07 @regression interest at max − step (19.75 %)', async ({ emi }) => {
    await emi.pressSliderKey('rate', 'End');
    await emi.pressSliderKey('rate', 'ArrowLeft');
    expect(await emi.inputValue('rate')).toBe(19.75);
    await expectOutputsMatchOracle(emi, { ...base, ratePct: 19.75 });
  });

  test('TC-BVA-08 @regression interest at maximum (20 %)', async ({ emi }) => {
    await emi.pressSliderKey('rate', 'End');
    expect(await emi.inputValue('rate')).toBe(20);
    expect(await emi.handlePosition('rate')).toBeCloseTo(1, 1);
    await expectOutputsMatchOracle(emi, { ...base, ratePct: 20 });
  });
});

test.describe('Boundary — tenure', () => {
  test('TC-BVA-09 tenure at minimum via slider (0 Yr)', async ({ emi }) => {
    await emi.pressSliderKey('tenure', 'Home');
    const shown = await emi.inputValue('tenure');
    test.info().annotations.push({ type: 'observed', description: `slider Home → tenure box shows ${shown} Yr` });
    // Expected: EMI ₹0 for 0 yr, or a clamp to a documented minimum with a correct EMI — never NaN/Infinity.
    await expectSaneState(emi);
    if (shown > 0) await expectOutputsMatchOracle(emi);
    else expect((await emi.readOutputs()).emi).toBe(0);
  });

  test('TC-BVA-10 @regression tenure at min + step (0.5 Yr = 6 months)', async ({ emi }) => {
    // The slider cannot reach 0.5 (it stops at 1 yr), so the boundary is entered by typing.
    await emi.setByTyping('tenure', 0.5);
    expect(await emi.inputValue('tenure')).toBe(0.5);
    await expectOutputsMatchOracle(emi, { ...base, months: 6 });
  });

  test('TC-BVA-11 @regression tenure at max − step (29.5 Yr)', async ({ emi }) => {
    await emi.pressSliderKey('tenure', 'End');
    await emi.pressSliderKey('tenure', 'ArrowLeft');
    expect(await emi.inputValue('tenure')).toBe(29.5);
    await expectOutputsMatchOracle(emi, { ...base, months: 354 });
  });

  test('TC-BVA-12 @regression tenure at maximum (30 Yr)', async ({ emi }) => {
    await emi.pressSliderKey('tenure', 'End');
    expect(await emi.inputValue('tenure')).toBe(30);
    expect(await emi.handlePosition('tenure')).toBeCloseTo(1, 1);
    await expectOutputsMatchOracle(emi, { ...base, months: 360 });
  });

  test('TC-BVA-13 tenure 1 month (Mo mode)', async ({ emi }) => {
    await emi.selectTenureUnit('Mo');
    await emi.setByTyping('tenure', 1);
    expect(await emi.tenureMonths()).toBe(1);
    await expectOutputsMatchOracle(emi, { ...base, months: 1 }); // EMI = P × (1 + r)
  });

  test('TC-BVA-14 tenure 360 months (Mo mode max)', async ({ emi }) => {
    await emi.selectTenureUnit('Mo');
    await emi.pressSliderKey('tenure', 'End');
    await expect(emi.input('tenure')).toHaveValue('360');
    await expectOutputsMatchOracle(emi, { ...base, months: 360 });
    await expectConsistentWithDisplayedInputs(emi);
  });
});
