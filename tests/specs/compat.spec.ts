import { test, expect } from '../fixtures/test';
import type { EmiPage } from '../pages/EmiPage';
import { close } from '../utils/format';
import { expectChartMatchesTable, expectOutputsMatchOracle } from '../utils/assertions';

// Compatibility — one core-flow test that runs in every Playwright project (see playwright.config.ts).
// Each project covers its own test case, recorded as an annotation, so nothing is skipped:
//   chromium → TC-CMP-01 · firefox → TC-CMP-02 · webkit → TC-CMP-03 · mobile-chrome / mobile-safari → TC-CMP-04

const TC_BY_PROJECT: Record<string, string> = {
  chromium: 'TC-CMP-01',
  firefox: 'TC-CMP-02',
  webkit: 'TC-CMP-03',
  'mobile-chrome': 'TC-CMP-04',
  'mobile-safari': 'TC-CMP-04',
};

async function coreFlow(emi: EmiPage, isMobile: boolean) {
  await expectOutputsMatchOracle(emi, { principal: 5_000_000, ratePct: 9, months: 240 });
  if (!isMobile) {
    // the year-wise chart is hidden on phones by design (see TC-UI-04)
    expectChartMatchesTable(await emi.readBarChart(), await emi.readTable());
  } else {
    await expect(emi.yearRows.first()).toBeVisible();
  }
  const ui = await emi.readOutputs();
  const x = await emi.downloadExcel();
  expect(close(x.summary.emi, ui.emi)).toBe(true);
  expect(x.months).toHaveLength(240);
}

test('TC-CMP-01 TC-CMP-02 TC-CMP-03 TC-CMP-04 @smoke @mobile core flow works in this browser / device', async ({ emi, page }, info) => {
  const tc = TC_BY_PROJECT[info.project.name] ?? 'TC-CMP-0?';
  const isMobile = info.project.name.startsWith('mobile');
  info.annotations.push({ type: 'test-case', description: `${tc} on ${info.project.name}` });

  await test.step(`${tc}: oracle, chart ↔ table, Excel`, () => coreFlow(emi, isMobile));

  if (isMobile) {
    await test.step(`${tc}: amount slider usable by touch`, async () => {
      const track = emi.sliderTrack('amount');
      await track.scrollIntoViewIfNeeded();
      const tb = (await track.boundingBox())!;
      const before = await emi.inputValue('amount');
      await page.touchscreen.tap(tb.x + tb.width * 0.75, tb.y + tb.height / 2);
      await emi.settle();
      await expect.poll(() => emi.inputValue('amount'), { message: 'amount changed by tap on slider', timeout: 3_000 }).not.toBe(before);
      await expectOutputsMatchOracle(emi);
    });
  }
});
