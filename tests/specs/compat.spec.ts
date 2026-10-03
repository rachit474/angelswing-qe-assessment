import { test, expect } from '../fixtures/test';
import type { EmiPage } from '../pages/EmiPage';
import { close } from '../utils/format';
import { expectChartMatchesTable, expectOutputsMatchOracle } from '../utils/assertions';

// Compatibility — the same core flow per Playwright project (see playwright.config.ts).

async function coreFlow(emi: EmiPage) {
  await expectOutputsMatchOracle(emi, { principal: 5_000_000, ratePct: 9, months: 240 });
  expectChartMatchesTable(await emi.readBarChart(), await emi.readTable());
  const ui = await emi.readOutputs();
  const x = await emi.downloadExcel();
  expect(close(x.summary.emi, ui.emi)).toBe(true);
  expect(x.months).toHaveLength(240);
}

const desktop: Array<[string, string]> = [['TC-CMP-01', 'chromium'], ['TC-CMP-02', 'firefox'], ['TC-CMP-03', 'webkit']];

for (const [tc, project] of desktop) {
  test(`${tc} @smoke core flow works on ${project}`, async ({ emi }, info) => {
    test.skip(info.project.name !== project, `runs in the ${project} project only`);
    await coreFlow(emi);
  });
}

test('TC-CMP-04 @smoke @mobile core flow works on mobile (Pixel 7, iPhone 14)', async ({ emi, page }, info) => {
  test.skip(!info.project.name.startsWith('mobile'), 'runs in mobile projects only');
  await coreFlow(emi);
  // sliders usable by touch: tap the amount track at 75 %
  const track = emi.sliderTrack('amount');
  await track.scrollIntoViewIfNeeded();
  const tb = (await track.boundingBox())!;
  const before = await emi.inputValue('amount');
  await page.touchscreen.tap(tb.x + tb.width * 0.75, tb.y + tb.height / 2);
  await expect.poll(() => emi.inputValue('amount'), { message: 'amount changed by tap on slider', timeout: 3_000 }).not.toBe(before);
  await expectOutputsMatchOracle(emi);
});
