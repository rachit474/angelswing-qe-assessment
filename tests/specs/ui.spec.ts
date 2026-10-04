import { test, expect } from '../fixtures/test';
import type { Page } from '@playwright/test';
import { formatINR, parseINR } from '../utils/format';
import { EmiPage } from '../pages/EmiPage';
import fs from 'fs';
import path from 'path';

// UI / UX — formatting, responsive layout, visual snapshot, perceived performance.
// TC-UI-02, 03, 09 are manual checklist items.

async function noHorizontalScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

test.describe('UI / UX', () => {
  test('TC-UI-01 currency uses ₹ and Indian digit grouping, no decimals', async ({ emi }) => {
    for (const l of [
      { principal: 5_000_000, ratePct: 9, tenure: 20 },
      { principal: 20_000_000, ratePct: 20, tenure: 30 },
    ]) {
      if (l.principal !== 5_000_000) await emi.setLoan(l, 'type');
      expect.soft(await emi.inputText('amount')).toBe(formatINR(l.principal));
      for (const [k, t] of Object.entries(await emi.readOutputTexts())) {
        expect.soft(t, `${k} has ₹`).toMatch(/^₹\s?/);
        expect.soft(t, `${k} has no decimals`).not.toMatch(/\.\d/);
        expect.soft(t.replace(/^₹\s?/, ''), `${k} Indian grouping`).toBe(formatINR(parseINR(t)));
      }
      const row = (await emi.readTable())[1];
      const cells = await emi.yearRows.nth(1).locator('td').allTextContents();
      for (const c of cells.slice(1, 5)) {
        expect.soft(c.trim(), 'table cell format').toMatch(/^₹\s?(\d{1,2}(,\d{2})*,\d{3}|\d{1,3})$/);
      }
      expect.soft(row.principal).toBeGreaterThan(0);
    }
  });

  test('TC-UI-04 @mobile mobile 375 px layout has no horizontal scroll', async ({ emi, page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await emi.open();
    expect(await noHorizontalScroll(page), 'no horizontal scroll at 375 px').toBe(true);
    for (const l of [emi.input('amount'), emi.input('rate'), emi.input('tenure'), emi.emi, emi.totalPayment]) {
      await l.scrollIntoViewIfNeeded();
      await expect.soft(l).toBeVisible();
      const box = (await l.boundingBox())!;
      expect.soft(box.x >= 0 && box.x + box.width <= 376, 'element within viewport width').toBe(true);
    }
    // By design the year-wise chart is hidden below 480 px (site CSS: .hidden-ts { display: none } @ max-width 479px);
    // the schedule table must still be available.
    await expect(page.locator('#emibarchart')).toBeHidden();
    await expect(emi.yearRows.first()).toBeVisible();
    test.info().annotations.push({ type: 'by-design', description: 'Year-wise chart hidden on phones (< 480 px); table shown instead' });
  });

  test('TC-UI-05 tablet 768 px and desktop 1280 px layouts', async ({ emi, page }) => {
    for (const vp of [{ width: 768, height: 1024 }, { width: 1280, height: 720 }]) {
      await test.step(`${vp.width}×${vp.height}`, async () => {
        await page.setViewportSize(vp);
        await emi.open();
        expect.soft(await noHorizontalScroll(page), `no horizontal scroll at ${vp.width}`).toBe(true);
        const fit = await page.evaluate(() =>
          ['#emipiechart', '#emibarchart'].map(s => {
            const el = document.querySelector(s) as HTMLElement;
            const svg = el.querySelector('svg')!.getBoundingClientRect();
            return svg.width <= el.getBoundingClientRect().width + 1;
          }),
        );
        expect.soft(fit, 'charts fit their containers').toEqual([true, true]);
        await expect.soft(emi.emi).toBeVisible();
      });
    }
  });

  test('TC-UI-06 calculator panel visual snapshot', async ({ emi, page }, info) => {
    // First run: npm run test:snapshots (baselines are per browser AND per OS: -darwin, -linux, -win32)
    const baseline = info.snapshotPath('calculator-panel.png');
    test.skip(!!process.env.CI && !fs.existsSync(baseline), `no baseline for this OS/browser on CI: ${path.basename(baseline)}`);
    await emi.calculator.scrollIntoViewIfNeeded();
    const box = (await emi.calculator.boundingBox())!;
    // Fixed 680×370 clip anchored at the panel's top-left: the panel's own width varies by ±1 px
    // between headed / headless runs, which made the element screenshot change size (684 vs 685).
    await expect(page).toHaveScreenshot('calculator-panel.png', {
      clip: { x: Math.round(box.x), y: Math.round(box.y), width: 680, height: 370 },
      maxDiffPixelRatio: 0.02,
      animations: 'disabled',
      mask: [page.locator('.adsbygoogle, ins, iframe')],
    });
  });

  test('TC-UI-07 outputs update within 500 ms of an input change', async ({ emi }) => {
    const before = await emi.emi.innerText();
    const box = emi.input('amount');
    await box.fill('10000000');
    const t0 = Date.now();
    await box.press('Tab');
    await emi.waitForEmiChange(before, 2_000);
    const ms = Date.now() - t0;
    test.info().annotations.push({ type: 'recalc-ms', description: `${ms} ms (includes automation overhead)` });
    expect(ms).toBeLessThanOrEqual(500);
  });

  test('TC-UI-08 calculator usable within 5 s of navigation', async ({ page }) => {
    // Budget: 5 s locally (the requirement). CI runners sit far from the site and add network latency,
    // so CI gets 10 s by default. Override with LOAD_BUDGET_MS. The measured time is always annotated.
    const budget = Number(process.env.LOAD_BUDGET_MS ?? (process.env.CI ? 10_000 : 5_000));
    const fresh = new EmiPage(page);
    const t0 = Date.now();
    await fresh.open();
    const ms = Date.now() - t0;
    test.info().annotations.push({ type: 'load-ms', description: `${ms} ms to EMI + chart rendered (ads blocked), budget ${budget} ms` });
    if (ms > 5_000) {
      test.info().annotations.push({ type: 'warning', description: `Load ${ms} ms is above the 5 s requirement (allowed by ${budget} ms environment budget)` });
    }
    expect(ms).toBeLessThanOrEqual(budget);
  });
});
