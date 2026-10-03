import { test, expect } from '@playwright/test';
import { execFileSync } from 'child_process';
import path from 'path';
import cases from '../data/test-cases.json';

// TC-REG-02 — the automated suite is traceable to the test-case workbook, and the @regression tag
// covers every P1 calculation, chart, schedule, export and boundary case.

type Listed = { title: string; tags: string[]; file: string };

function listTests(): Listed[] {
  const root = path.resolve(__dirname, '../..');
  const cli = require.resolve('@playwright/test/cli');
  const out = execFileSync(process.execPath, [cli, 'test', '--list', '--reporter=json', '--project=unit', '--project=chromium', '--project=mobile-chrome'], {
    cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, env: { ...process.env, PW_TRACE_LIST: '1' },
  });
  const report = JSON.parse(out.slice(out.indexOf('{')));
  const found: Listed[] = [];
  const walk = (suite: any, prefix: string[]) => {
    for (const s of suite.suites ?? []) walk(s, [...prefix, s.title]);
    for (const spec of suite.specs ?? []) found.push({ title: [...prefix, spec.title].join(' › '), tags: spec.tags ?? [], file: spec.file });
  };
  for (const s of report.suites) walk(s, []);
  return found;
}

test.describe('TC-REG-02 @regression @unit traceability', () => {
  test.skip(!!process.env.PW_TRACE_LIST, 'nested listing');
  test.setTimeout(120_000);

  test('every automated test case has a test, and P1 core cases are tagged @regression', () => {
    const listed = listTests();
    const idsIn = (t: string): string[] => t.match(/TC-[A-Z0-9]+-\d{2}/g) ?? [];
    const automated = cases.filter(c => c.auto === 'Y');
    const missing = automated.filter(c => !listed.some(l => idsIn(l.title).includes(c.id))).map(c => c.id);
    expect(missing, 'automated TC-IDs without a test').toEqual([]);

    const p1Core = cases.filter(c => c.pri === 'P1' && ['CAL', 'CHT', 'SCH', 'EXP', 'BVA'].includes(c.type));
    const untagged = p1Core.filter(c => !listed.some(l => idsIn(l.title).includes(c.id) && /@regression/.test(l.title))).map(c => c.id);
    expect(untagged, 'P1 core cases missing @regression').toEqual([]);

    const unknown = [...new Set(listed.flatMap(l => idsIn(l.title)))].filter(id => !cases.some(c => c.id === id));
    expect(unknown, 'tests referencing TC-IDs not in the workbook').toEqual([]);
    test.info().annotations.push({ type: 'coverage', description: `${automated.length} automated cases mapped to ${listed.length} listed tests` });
  });
});
