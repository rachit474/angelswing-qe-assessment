import { test, expect } from '../fixtures/test';
import type { EmiPage, SliderKey } from '../pages/EmiPage';
import { expectConsistentWithDisplayedInputs, expectOutputsMatchOracle } from '../utils/assertions';

// Negative — invalid / out-of-range input, entered with real keystrokes.
// Common expectation: never NaN / Infinity / blank / negative, and the outputs always match what the boxes show.
// Where the right behaviour is undecided (Q-01…Q-03 in docs/01-requirements.md) the test accepts either
// "clamp/reject" or "accept and calculate correctly", and records what it saw as an annotation.

async function observe(emi: EmiPage, key: SliderKey, typed: string) {
  const shown = await emi.inputText(key);
  test.info().annotations.push({ type: 'observed', description: `${key}: typed "${typed}" → box "${shown}", EMI ${await emi.emi.innerText()}` });
  return shown;
}

test.describe('Negative — loan amount', () => {
  test('TC-NEG-01 amount: letters are rejected', async ({ emi }) => {
    await emi.setByTyping('amount', 'abc');
    const shown = await observe(emi, 'amount', 'abc');
    expect(shown).not.toMatch(/[a-z]/i);
    await expectConsistentWithDisplayedInputs(emi);
  });

  test('TC-NEG-02 amount: negative value is not silently converted', async ({ emi }) => {
    test.fail(true, 'Known product defect BUG-002 (output/EMI_Bug_Reports.docx) — remove this line once fixed');
    await emi.setByTyping('amount', '-500000');
    await observe(emi, 'amount', '-500000');
    await expectConsistentWithDisplayedInputs(emi);
    // Q-02: dropping the minus sign and calculating for +5,00,000 without any message is a defect candidate.
    const silentlyPositive = (await emi.inputValue('amount')) === 500_000;
    expect(silentlyPositive, 'negative amount silently became 5,00,000').toBe(false);
  });

  test('TC-NEG-03 amount: empty field on blur', async ({ emi }) => {
    await emi.setByTyping('amount', '');
    await observe(emi, 'amount', '');
    await expectConsistentWithDisplayedInputs(emi);
  });

  test('TC-NEG-04 amount: typed above slider maximum', async ({ emi }) => {
    await emi.setByTyping('amount', '25000000');
    const v = await emi.inputValue('amount');
    await observe(emi, 'amount', '25000000');
    expect([20_000_000, 25_000_000], 'clamped to max or accepted as typed').toContain(v);
    expect(await emi.handlePosition('amount')).toBeCloseTo(1, 1);
    await expectConsistentWithDisplayedInputs(emi);
  });

  test('TC-NEG-05 amount: very large pasted number', async ({ emi, page }) => {
    await emi.setByPaste('amount', '99999999999999999999');
    await observe(emi, 'amount', '99999999999999999999');
    await expectConsistentWithDisplayedInputs(emi);
    const overflow = await page.evaluate(() =>
      ['#emiamount', '#emitotalinterest', '#emitotalamount'].filter(s => {
        const el = document.querySelector(s) as HTMLElement;
        return el.scrollWidth > el.clientWidth + 1;
      }),
    );
    expect(overflow, 'output boxes overflow').toEqual([]);
  });

  test('TC-NEG-06 amount: symbols / scientific notation', async ({ emi }) => {
    test.fail(true, 'Known product defect BUG-003 (output/EMI_Bug_Reports.docx) — remove this line once fixed');
    await emi.setByTyping('amount', '5,00,000₹@');
    expect(await emi.inputValue('amount'), '"5,00,000₹@" parsed as 5,00,000').toBe(500_000);
    await expectConsistentWithDisplayedInputs(emi);
    await emi.setByTyping('amount', '1e7');
    const v = await emi.inputValue('amount');
    await observe(emi, 'amount', '1e7');
    expect([10_000_000, 500_000], '"1e7" parsed as 1,00,00,000 or rejected (keeps previous)').toContain(v);
    await expectConsistentWithDisplayedInputs(emi);
  });
});

test.describe('Negative — interest rate', () => {
  test('TC-NEG-07 interest: zero', async ({ emi }) => {
    await emi.setByTyping('rate', '0');
    await observe(emi, 'rate', '0');
    await expectConsistentWithDisplayedInputs(emi); // zero rate, if accepted, must be straight-line P / n
  });

  test('TC-NEG-08 interest: below and above slider range', async ({ emi }) => {
    for (const [typed, clamp, end] of [['3', 5, 0], ['25', 20, 1]] as const) {
      await emi.setByTyping('rate', typed);
      const v = await emi.inputValue('rate');
      await observe(emi, 'rate', typed);
      expect.soft([clamp, Number(typed)], `rate ${typed}: clamped or accepted`).toContain(v);
      expect.soft(await emi.handlePosition('rate'), `rate ${typed}: handle at slider end`).toBeCloseTo(end, 1);
      await expectConsistentWithDisplayedInputs(emi);
    }
  });

  test('TC-NEG-09 interest: malformed decimal / letters', async ({ emi }) => {
    test.fail(true, 'Known product defect BUG-001 (output/EMI_Bug_Reports.docx) — remove this line once fixed');
    for (const typed of ['9..5', 'abc']) {
      await emi.setByTyping('rate', typed);
      await observe(emi, 'rate', typed);
      await expectConsistentWithDisplayedInputs(emi);
    }
  });
});

test.describe('Negative — tenure', () => {
  test('TC-NEG-10 tenure: zero typed', async ({ emi }) => {
    await emi.setByTyping('tenure', '0');
    await observe(emi, 'tenure', '0');
    await expectConsistentWithDisplayedInputs(emi);
  });

  test('TC-NEG-11 tenure: above slider maximum', async ({ emi }) => {
    await emi.setByTyping('tenure', '35');
    const v = await emi.inputValue('tenure');
    await observe(emi, 'tenure', '35');
    expect([30, 35], 'clamped to 30 or accepted').toContain(v);
    expect(await emi.handlePosition('tenure')).toBeCloseTo(1, 1);
    await expectConsistentWithDisplayedInputs(emi);
  });

  test('TC-NEG-12 tenure: decimal months in Mo mode', async ({ emi }) => {
    await emi.selectTenureUnit('Mo');
    await emi.setByTyping('tenure', '6.5');
    await observe(emi, 'tenure', '6.5');
    await expectConsistentWithDisplayedInputs(emi);
  });

  test('TC-NEG-13 rapid slider movement leaves no stale results', async ({ emi, page }) => {
    for (const key of ['amount', 'rate', 'tenure'] as const) {
      const tb = (await emi.sliderTrack(key).boundingBox())!;
      const hb = (await emi.sliderHandle(key).boundingBox())!;
      await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
      await page.mouse.down();
      for (let i = 0; i < 10; i++) {
        await page.mouse.move(tb.x + tb.width * 0.9, tb.y + tb.height / 2, { steps: 2 });
        await page.mouse.move(tb.x + tb.width * 0.1, tb.y + tb.height / 2, { steps: 2 });
      }
      await page.mouse.up();
    }
    await emi.setLoan({ principal: 7_500_000, ratePct: 7.5, tenure: 25 }, 'slider');
    await expectOutputsMatchOracle(emi, { principal: 7_500_000, ratePct: 7.5, months: 300 });
  });
});
