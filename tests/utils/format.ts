/** "₹ 1,07,96,711" → 10796711 · "53.7%" → 53.7 · "2026" → 2026 · "" → NaN */
export function parseINR(text: string | null | undefined): number {
  const cleaned = String(text ?? '').replace(/[^\d.\-]/g, '');
  return cleaned === '' || cleaned === '-' || cleaned === '.' ? NaN : Number(cleaned);
}

/** 10796711 → "1,07,96,711" (Indian digit grouping, no decimals) */
export function formatINR(value: number): string {
  return Math.round(value).toLocaleString('en-IN');
}

/** |actual − expected| ≤ tol */
export function close(actual: number, expected: number, tol = 1): boolean {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= tol;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** "Oct 2026" → { year: 2026, month: 9 } (month is 0-based) */
export function parseMonthYear(text: string): { year: number; month: number } {
  const m = text.trim().match(/^([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/);
  if (!m) throw new Error(`Unrecognised month-year: "${text}"`);
  const month = MONTHS.indexOf(m[1].toLowerCase());
  if (month < 0) throw new Error(`Unrecognised month: "${m[1]}"`);
  return { year: Number(m[2]), month };
}
