import { Page, Locator, expect, Download } from '@playwright/test';
import * as XLSX from 'xlsx';
import { parseINR, parseMonthYear } from '../utils/format';

export type SliderKey = 'amount' | 'rate' | 'tenure';
export type TenureUnit = 'Yr' | 'Mo';
export type LoanTab = 'Home Loan' | 'Personal Loan' | 'Car Loan';
export type SliderKeyPress = 'ArrowRight' | 'ArrowLeft' | 'Home' | 'End' | 'PageUp' | 'PageDown';

export interface TableRow { year: string; principal: number; interest: number; total: number; balance: number; loanPaidPct: number }
export interface MonthRow { month: string; principal: number; interest: number; total: number; balance: number; loanPaidPct: number }
export interface ExcelData {
  filename: string;
  sheetNames: string[];
  rows: unknown[][];
  inputs: { amount: number; ratePct: number; tenureMonths: number; amountLabel: string };
  summary: { emi: number; totalInterest: number; totalPayment: number };
  header: string[];
  months: Array<{ n: number; monthYear: string; principal: number; interest: number; total: number; balance: number; paidPct: number }>;
}

/** Locators verified against the live page on 2026-10-03. Keep every selector in this file. */
const SEL = {
  amount: { slider: '#loanamountslider', input: '#loanamount' },
  rate: { slider: '#loaninterestslider', input: '#loaninterest' },
  tenure: { slider: '#loantermslider', input: '#loanterm' },
  emi: '#emiamount p span',
  totalInterest: '#emitotalinterest p span',
  totalPayment: '#emitotalamount p span',
  calculator: '#emicalculatorinnerform',
  tenureTicks: '#loantermsteps',
  yearRows: '#emipaymenttable tr.yearlypaymentdetails',
  monthBlocks: '#emipaymenttable tr.monthlypaymentdetails',
  tableHeader: '#emipaymenttable th',
  startMonth: '#startmonthyear',
  picker: '.datepicker-dropdown',
  yearFormat: '#yearformat',
  excel: 'a.ecaldownloadexcel',
  pdf: 'a.ecaldownloadpdf',
  share: 'a.ecalshare',
  shareLink: '#sharelink',
  pieLabels: '#emipiechart .highcharts-data-label',
  pieLegend: '#emipiechart .highcharts-legend-item',
  barTooltip: '#emibarchart .highcharts-tooltip',
  tabs: { 'Home Loan': '#home-loan a', 'Personal Loan': '#personal-loan a', 'Car Loan': '#car-loan a' },
} as const;

export class EmiPage {
  readonly emi: Locator;
  readonly totalInterest: Locator;
  readonly totalPayment: Locator;
  readonly calculator: Locator;
  readonly yearRows: Locator;
  readonly excelButton: Locator;
  readonly pdfButton: Locator;
  readonly shareButton: Locator;

  constructor(readonly page: Page) {
    this.emi = page.locator(SEL.emi);
    this.totalInterest = page.locator(SEL.totalInterest);
    this.totalPayment = page.locator(SEL.totalPayment);
    this.calculator = page.locator(SEL.calculator);
    this.yearRows = page.locator(SEL.yearRows);
    this.excelButton = page.locator(SEL.excel);
    this.pdfButton = page.locator(SEL.pdf);
    this.shareButton = page.locator(SEL.share);
  }

  // ---------- navigation ----------

  /** Open the calculator (or a given path) and wait until outputs and the year-wise chart are rendered. */
  async open(path = '/'): Promise<void> {
    await this.page.goto(path);
    await this.waitForRender();
  }

  async waitForRender(): Promise<void> {
    await expect(this.emi).toHaveText(/\d/);
    await this.page.waitForFunction(() => {
      const H = (window as any).Highcharts;
      return !!H?.charts?.some((c: any) => c?.renderTo?.id === 'emibarchart' && c.series?.length >= 3);
    });
  }

  /** Wait until the EMI text differs from `previous` (outputs recalculated). */
  async waitForEmiChange(previous: string, timeout = 5_000): Promise<void> {
    await expect(this.emi).not.toHaveText(previous, { timeout });
  }


  /**
   * Wait until the calculator has finished recalculating: input boxes, outputs, pie labels and the
   * schedule must stay unchanged for `quietMs`. The site recalculates a moment after blur / key-up,
   * so reading immediately can return the previous values (see run of 2026-10-03, TC-FUN-06).
   */
  async settle(quietMs = 400, timeout = 4_000): Promise<void> {
    const snapshot = () => this.page.evaluate(() => {
      const q = (s: string) => document.querySelector(s)?.textContent ?? '';
      const v = (s: string) => (document.querySelector(s) as HTMLInputElement | null)?.value ?? '';
      const rows = document.querySelectorAll('#emipaymenttable tr.yearlypaymentdetails');
      return [v('#loanamount'), v('#loaninterest'), v('#loanterm'), q('#emiamount'), q('#emitotalinterest'),
        q('#emitotalamount'), rows.length, rows[0]?.textContent ?? '', rows[rows.length - 1]?.textContent ?? '',
        Array.from(document.querySelectorAll('#emipiechart .highcharts-data-label')).map(e => e.textContent).join(',')].join('|');
    });
    const end = Date.now() + timeout;
    let prev = await snapshot();
    let quietSince = Date.now();
    while (Date.now() < end) {
      await this.page.waitForTimeout(100);
      const cur = await snapshot();
      if (cur !== prev) { prev = cur; quietSince = Date.now(); }
      else if (Date.now() - quietSince >= quietMs) return;
    }
  }

  // ---------- inputs ----------

  input(key: SliderKey): Locator {
    return this.page.locator(SEL[key].input);
  }

  sliderTrack(key: SliderKey): Locator {
    return this.page.locator(SEL[key].slider);
  }

  sliderHandle(key: SliderKey): Locator {
    return this.page.locator(`${SEL[key].slider} .ui-slider-handle`);
  }

  async inputText(key: SliderKey): Promise<string> {
    return this.input(key).inputValue();
  }

  async inputValue(key: SliderKey): Promise<number> {
    return parseINR(await this.inputText(key));
  }

  /** Slider min / max / step / value straight from the jQuery UI widget. */
  async sliderOptions(key: SliderKey): Promise<{ min: number; max: number; step: number; value: number }> {
    return this.page.evaluate(sel => {
      const $ = (window as any).jQuery;
      const s = $(sel);
      return { min: s.slider('option', 'min'), max: s.slider('option', 'max'), step: s.slider('option', 'step'), value: s.slider('value') };
    }, SEL[key].slider);
  }

  /** Handle position as a fraction of the track width (0 … 1). */
  async handlePosition(key: SliderKey): Promise<number> {
    const tb = (await this.sliderTrack(key).boundingBox())!;
    const hb = (await this.sliderHandle(key).boundingBox())!;
    return (hb.x + hb.width / 2 - tb.x) / tb.width;
  }

  /** Drag the slider handle towards the target, then fine-tune with arrow keys (one step per press). */
  async setBySlider(key: SliderKey, target: number, maxNudges = 250): Promise<number> {
    const { min, max } = await this.sliderOptions(key);
    const track = this.sliderTrack(key);
    const handle = this.sliderHandle(key);
    await track.scrollIntoViewIfNeeded();
    const tb = (await track.boundingBox())!;
    const hb = (await handle.boundingBox())!;
    // In Mo mode the slider still works in years; convert the target.
    const sliderTarget = key === 'tenure' && (await this.tenureUnit()) === 'Mo' ? target / 12 : target;
    const ratio = Math.min(1, Math.max(0, (sliderTarget - min) / (max - min)));

    await this.page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
    await this.page.mouse.down();
    await this.page.mouse.move(tb.x + tb.width * ratio, tb.y + tb.height / 2, { steps: 15 });
    await this.page.mouse.up();

    await handle.focus();
    for (let i = 0; i < maxNudges; i++) {
      const before = await this.inputValue(key);
      if (Math.abs(before - target) < 1e-9) break;
      await this.page.keyboard.press(before < target ? 'ArrowRight' : 'ArrowLeft');
      const after = await this.inputValue(key);
      if (after === before) break; // end stop
      if ((before < target && after > target) || (before > target && after < target)) break; // crossed target
    }
    await this.settle();
    return this.inputValue(key);
  }

  /** Press a key on a focused slider handle `times` times. */
  async pressSliderKey(key: SliderKey, press: SliderKeyPress, times = 1): Promise<void> {
    await this.sliderHandle(key).focus();
    for (let i = 0; i < times; i++) await this.page.keyboard.press(press);
    await this.settle();
  }

  /** Type a value into the text box with real keystrokes and commit it with Tab. */
  async setByTyping(key: SliderKey, value: string | number): Promise<void> {
    const box = this.input(key);
    await this.settle(); // let any previous recalculation finish before moving focus
    await box.focus(); // focus, not click: a pointer click hung in Firefox while the page was redrawing
    await box.press('ControlOrMeta+a');
    await box.press('Backspace');
    if (String(value) !== '') await box.pressSequentially(String(value));
    await box.press('Tab');
    await this.settle();
  }

  /** Paste a value (clipboard-free: sets the value like a paste, then commits with Tab). */
  async setByPaste(key: SliderKey, value: string): Promise<void> {
    const box = this.input(key);
    await box.fill(value);
    await box.press('Tab');
    await this.settle();
  }

  /** Set all three inputs. how='slider' uses the sliders (brief 3a); 'type' uses the text boxes. */
  async setLoan(l: { principal: number; ratePct: number; tenure: number; unit?: TenureUnit }, how: 'slider' | 'type' = 'type'): Promise<void> {
    const unit = l.unit ?? 'Yr';
    if ((await this.tenureUnit()) !== unit) await this.selectTenureUnit(unit);
    if (how === 'slider') {
      await this.setBySlider('amount', l.principal);
      await this.setBySlider('rate', l.ratePct);
      await this.setBySlider('tenure', l.tenure);
    } else {
      await this.setByTyping('amount', l.principal);
      await this.setByTyping('rate', l.ratePct);
      await this.setByTyping('tenure', l.tenure);
    }
  }

  async selectTenureUnit(unit: TenureUnit): Promise<void> {
    const id = unit === 'Yr' ? 'loanyears' : 'loanmonths';
    await this.page.locator(`label:has(#${id})`).click();
    await expect(this.page.locator(`#${id}`)).toBeChecked();
    await this.settle();
  }

  async tenureUnit(): Promise<TenureUnit> {
    return (await this.page.locator('#loanmonths').isChecked()) ? 'Mo' : 'Yr';
  }

  /** Tenure in months, whatever unit is selected. */
  async tenureMonths(): Promise<number> {
    const v = await this.inputValue('tenure');
    return (await this.tenureUnit()) === 'Mo' ? v : Math.round(v * 12);
  }

  /** Inputs as displayed, in oracle units. */
  async displayedLoan(): Promise<{ principal: number; ratePct: number; months: number }> {
    return { principal: await this.inputValue('amount'), ratePct: await this.inputValue('rate'), months: await this.tenureMonths() };
  }

  async selectLoanTab(name: LoanTab): Promise<void> {
    await this.page.locator(SEL.tabs[name]).click();
    await expect(this.page.locator(SEL.tabs[name]).locator('xpath=..')).toHaveClass(/active/);
    await this.waitForRender();
    await this.settle();
  }

  tenureTicks(): Locator {
    return this.page.locator(SEL.tenureTicks);
  }

  amountLabel(): Locator {
    return this.page.locator('label[for="loanamount"]');
  }

  // ---------- schedule settings ----------

  /** Schedule start month shown on the page, e.g. "Oct 2026" → { year: 2026, month: 9 }. */
  async startMonth(): Promise<{ year: number; month: number }> {
    return parseMonthYear(await this.page.locator(SEL.startMonth).inputValue());
  }

  /** Pick a start month through the month-picker UI. month: 'Jan' … 'Dec'. */
  async setStartMonth(year: number, month: string): Promise<void> {
    await this.page.locator(SEL.startMonth).click();
    const months = this.page.locator(`${SEL.picker} .datepicker-months`);
    await expect(months).toBeVisible();
    for (let i = 0; i < 30; i++) {
      const shown = Number((await months.locator('.datepicker-switch').innerText()).trim());
      if (shown === year) break;
      await months.locator(shown < year ? '.next' : '.prev').click();
    }
    await months.locator('span.month', { hasText: new RegExp(`^${month}$`) }).click();
    await expect(this.page.locator(SEL.startMonth)).toHaveValue(`${month} ${year}`);
    await this.waitForRender();
    await this.settle();
  }

  async selectYearFormat(format: 'calendar' | 'financial'): Promise<void> {
    await this.page.locator(SEL.yearFormat).selectOption({ index: format === 'calendar' ? 0 : 1 });
    await this.settle();
  }

  // ---------- outputs ----------

  async readOutputs(): Promise<{ emi: number; totalInterest: number; totalPayment: number }> {
    return {
      emi: parseINR(await this.emi.innerText()),
      totalInterest: parseINR(await this.totalInterest.innerText()),
      totalPayment: parseINR(await this.totalPayment.innerText()),
    };
  }

  /** Raw output texts including the ₹ sign (for formatting checks). */
  async readOutputTexts(): Promise<{ emi: string; totalInterest: string; totalPayment: string }> {
    const t = (sel: string) => this.page.locator(sel.replace(' span', '')).innerText();
    return { emi: await t(SEL.emi), totalInterest: await t(SEL.totalInterest), totalPayment: await t(SEL.totalPayment) };
  }

  async tableHeaders(): Promise<string[]> {
    return (await this.page.locator(SEL.tableHeader).allTextContents()).map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
  }

  /** Year-wise table. Uses textContent because some columns are hidden at narrow widths. */
  async readTable(): Promise<TableRow[]> {
    const rows = await this.yearRows.evaluateAll(trs =>
      trs.map(tr => Array.from(tr.querySelectorAll(':scope > td')).map(td => (td.textContent ?? '').trim())),
    );
    return rows.map(c => ({
      year: c[0], principal: parseINR(c[1]), interest: parseINR(c[2]), total: parseINR(c[3]), balance: parseINR(c[4]), loanPaidPct: parseINR(c[5]),
    }));
  }

  /** Click a year cell (+) to expand / collapse it. */
  async toggleYear(index: number): Promise<void> {
    await this.yearRows.nth(index).locator('td.paymentyear').click();
  }

  yearToggleCell(index: number): Locator {
    return this.yearRows.nth(index).locator('td.paymentyear');
  }

  monthContainer(index: number): Locator {
    return this.page.locator(SEL.monthBlocks).nth(index).locator('.monthlypaymentcontainer');
  }

  async readMonths(index: number): Promise<MonthRow[]> {
    const rows = await this.monthContainer(index).locator('tr').evaluateAll(trs =>
      trs.map(tr => Array.from(tr.querySelectorAll('td')).map(td => (td.textContent ?? '').trim())),
    );
    return rows.filter(c => c.length >= 5).map(c => ({
      month: c[0], principal: parseINR(c[1]), interest: parseINR(c[2]), total: parseINR(c[3]), balance: parseINR(c[4]), loanPaidPct: parseINR(c[5]),
    }));
  }

  // ---------- charts ----------

  /** Year-wise bar/line chart series from Highcharts: Interest, Principal, Balance. */
  async readBarChart(): Promise<Array<{ name: string; points: Array<{ x: string; y: number }> }> | null> {
    return this.page.evaluate(() => {
      const H = (window as any).Highcharts;
      const c = H?.charts?.find((x: any) => x?.renderTo?.id === 'emibarchart');
      if (!c) return null;
      return c.series.map((s: any) => ({
        name: String(s.name),
        points: s.data.map((p: any) => ({ x: String(p.category), y: Number(p.y) })),
      }));
    });
  }

  async chartCategories(): Promise<string[]> {
    return this.page.evaluate(() => {
      const c = (window as any).Highcharts.charts.find((x: any) => x?.renderTo?.id === 'emibarchart');
      return c.xAxis[0].categories.map(String);
    });
  }

  /** Pie chart: principal vs interest values and percentages. */
  async readPie(): Promise<Array<{ name: string; value: number; pct: number }> | null> {
    return this.page.evaluate(() => {
      const H = (window as any).Highcharts;
      const c = H?.charts?.find((x: any) => x?.renderTo?.id === 'emipiechart');
      if (!c) return null;
      return c.series[0].data.map((p: any) => ({ name: String(p.name), value: Number(p.y), pct: Number(p.percentage) }));
    });
  }

  async pieLabelTexts(): Promise<string[]> {
    return (await this.page.locator(SEL.pieLabels).allTextContents()).map(t => t.trim());
  }

  /** Hover a column of the year-wise chart and return the tooltip text. */
  async hoverBar(pointIndex: number, seriesName = 'Principal'): Promise<string> {
    await this.page.locator('#emibarchart').scrollIntoViewIfNeeded();
    const pos = await this.page.evaluate(({ i, name }) => {
      const c = (window as any).Highcharts.charts.find((x: any) => x?.renderTo?.id === 'emibarchart');
      const p = c.series.find((x: any) => x.name === name).points[i];
      const box = c.container.getBoundingClientRect();
      const y = p.shapeArgs ? c.plotTop + p.shapeArgs.y + p.shapeArgs.height / 2 : c.plotTop + p.plotY;
      return { x: box.left + c.plotLeft + p.plotX, y: box.top + y };
    }, { i: pointIndex, name: seriesName });
    await this.page.mouse.move(pos.x, pos.y);
    const tip = this.page.locator(SEL.barTooltip);
    await expect(tip).toBeVisible();
    await expect(tip).toContainText(seriesName); // wait until the tooltip belongs to the hovered series
    return (await tip.textContent()) ?? '';
  }

  // ---------- downloads / share ----------

  async downloadExcel(): Promise<ExcelData> {
    const [download] = await Promise.all([this.page.waitForEvent('download'), this.excelButton.click()]);
    return EmiPage.parseExcel(download);
  }

  async downloadPdf(): Promise<{ filename: string; bytes: Buffer }> {
    const [download] = await Promise.all([this.page.waitForEvent('download'), this.pdfButton.click()]);
    const fs = await import('fs');
    return { filename: download.suggestedFilename(), bytes: fs.readFileSync((await download.path())!) };
  }

  static async parseExcel(download: Download): Promise<ExcelData> {
    const path = (await download.path())!;
    const wb = XLSX.readFile(path);
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0]], { header: 1, blankrows: true, defval: null });
    const find = (label: RegExp) => rows.find(r => typeof r?.[0] === 'string' && label.test(r[0] as string));
    const num = (r: unknown[] | undefined) => Number(r?.[1]);
    const headerIdx = rows.findIndex(r => r?.[0] === 'Month #');
    const months = rows.slice(headerIdx + 1).filter(r => typeof r?.[0] === 'number').map(r => ({
      n: Number(r[0]), monthYear: String(r[1]), principal: Number(r[2]), interest: Number(r[3]), total: Number(r[4]), balance: Number(r[5]), paidPct: Number(r[6]),
    }));
    const amountRow = find(/Loan Amount$/);
    return {
      filename: download.suggestedFilename(),
      sheetNames: wb.SheetNames,
      rows,
      inputs: { amount: num(amountRow), amountLabel: String(amountRow?.[0] ?? ''), ratePct: num(find(/^Interest Rate/)), tenureMonths: num(find(/^Loan Tenure/)) },
      summary: { emi: num(find(/^Loan EMI$/)), totalInterest: num(find(/^Total Interest Payable$/)), totalPayment: num(find(/^Total Payment/)) },
      header: headerIdx >= 0 ? (rows[headerIdx] as unknown[]).map(String) : [],
      months,
    };
  }

  /** Click Share and return the short link the site generates. */
  async createShareLink(): Promise<string> {
    await this.shareButton.click();
    const box = this.page.locator(SEL.shareLink);
    await expect(box).toHaveValue(/^https?:\/\//, { timeout: 15_000 });
    return box.inputValue();
  }
}
