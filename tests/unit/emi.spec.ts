import { test, expect } from '@playwright/test';
import { emi, totals, yearlySchedule } from '../utils/emi';
import { parseINR, formatINR, close, parseMonthYear } from '../utils/format';

// TC-REG-01 — the oracle must be right before it is allowed to judge the product.

test.describe('TC-REG-01 @regression @unit EMI formula oracle', () => {
  test('default 50L / 9 % / 20 yr matches the brief screenshot', () => {
    const t = totals(5_000_000, 9, 240);
    expect(t.emi).toBeCloseTo(44986.298, 2);
    expect(t.emiRounded).toBe(44986);
    expect(Math.round(t.totalPayment)).toBe(10_796_711);
    expect(Math.round(t.totalInterest)).toBe(5_796_711);
    expect(t.principalPct.toFixed(1)).toBe('46.3');
    expect(t.interestPct.toFixed(1)).toBe('53.7');
  });

  test('values observed on the live site (2026-10-03)', () => {
    expect(Math.round(emi(25_000_000, 9, 240))).toBe(224_931); // typed above slider max
    expect(Math.round(emi(5_000_000, 9, 246))).toBe(44_596); // 20.5 yr
    expect(Math.round(emi(5_000_000, 8.65, 240))).toBe(43_867); // decimal rate
    expect(Math.round(emi(5_000_000, 9, 12))).toBe(437_257); // 1 yr
  });

  test('edge inputs never produce NaN or Infinity', () => {
    expect(emi(0, 9, 240)).toBe(0);
    expect(emi(5_000_000, 9, 0)).toBe(0);
    expect(emi(1_200_000, 0, 12)).toBe(100_000); // zero rate → straight-line
    const oneMonth = emi(5_000_000, 9, 1);
    expect(oneMonth).toBeCloseTo(5_000_000 * (1 + 9 / 1200), 6);
  });

  test('year-wise schedule reproduces the brief table (start Feb 2026)', () => {
    const rows = yearlySchedule({ principal: 5_000_000, annualRatePct: 9, tenureMonths: 240, startYear: 2026, startMonth: 1 });
    const brief: Record<number, [number, number, number, number, string]> = {
      // year: [principal, interest, total, balance, paid %]
      2026: [85_508, 409_341, 494_849, 4_914_492, '1.71'],
      2027: [101_657, 438_179, 539_836, 4_812_835, '3.74'],
      2035: [208_287, 331_549, 539_836, 3_569_509, '28.61'],
      2045: [510_585, 29_251, 539_836, 44_651, '99.11'],
      2046: [44_651, 335, 44_986, 0, '100.00'],
    };
    expect(rows).toHaveLength(21);
    for (const [year, [p, i, t, b, pct]] of Object.entries(brief)) {
      const r = rows.find(x => x.year === Number(year))!;
      expect(close(r.principal, p), `${year} principal`).toBe(true);
      expect(close(r.interest, i), `${year} interest`).toBe(true);
      expect(close(r.total, t), `${year} total`).toBe(true);
      expect(close(r.balance, b), `${year} balance`).toBe(true);
      expect(r.loanPaidPct.toFixed(2), `${year} paid %`).toBe(pct);
    }
  });

  test('schedule invariants: sums, partial years, final balance', () => {
    const rows = yearlySchedule({ principal: 5_000_000, annualRatePct: 9, tenureMonths: 240, startYear: 2026, startMonth: 9 });
    expect(rows.map(r => r.months)).toEqual([3, ...Array(19).fill(12), 9]); // Oct 2026 start → 21 rows
    const sumP = rows.reduce((s, r) => s + r.principal, 0);
    const sumI = rows.reduce((s, r) => s + r.interest, 0);
    expect(sumP).toBeCloseTo(5_000_000, 4);
    expect(close(sumI, totals(5_000_000, 9, 240).totalInterest, 1)).toBe(true);
    expect(rows.at(-1)!.balance).toBe(0);
    expect(close(rows[0].total, 134_959)).toBe(true); // first row seen on the live site
  });

  test('financial-year grouping keeps totals and labels FY', () => {
    const input = { principal: 5_000_000, annualRatePct: 9, tenureMonths: 240, startYear: 2026, startMonth: 9 };
    const cal = yearlySchedule(input, 'calendar');
    const fy = yearlySchedule(input, 'financial');
    expect(fy[0].year).toBe('FY27');
    expect(fy[0].months).toBe(6); // Oct–Mar
    const sum = (rs: typeof cal) => rs.reduce((s, r) => s + r.interest, 0);
    expect(sum(fy)).toBeCloseTo(sum(cal), 6);
  });
});

test.describe('@unit formatting helpers', () => {
  test('parseINR / formatINR / parseMonthYear', () => {
    expect(parseINR('₹ 1,07,96,711')).toBe(10_796_711);
    expect(parseINR('53.7%')).toBe(53.7);
    expect(parseINR('')).toBeNaN();
    expect(formatINR(10_796_711)).toBe('1,07,96,711');
    expect(parseMonthYear('Oct 2026')).toEqual({ year: 2026, month: 9 });
  });
});
