import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

// TC-REG-03 — GitHub Actions runs the suite on push, PR and nightly and publishes reports.
// Static check of the workflow file; the live run is verified in the GitHub Actions tab.

const workflow = path.resolve(__dirname, '../../.github/workflows/playwright.yml');

test('TC-REG-03 @ci @unit GitHub Actions workflow triggers, browser matrix and report artifacts', () => {
  test.skip(!fs.existsSync(workflow), 'CI workflow not added yet (github-actions-ci step)');
  const yml = fs.readFileSync(workflow, 'utf8');
  expect.soft(yml).toMatch(/^\s*push:/m);
  expect.soft(yml).toMatch(/^\s*pull_request:/m);
  expect.soft(yml).toMatch(/schedule:\s*\n\s*-\s*cron:/m);
  for (const b of ['chromium', 'firefox', 'webkit']) expect.soft(yml, `matrix has ${b}`).toContain(b);
  expect.soft(yml).toContain('actions/upload-artifact');
  expect.soft(yml).toMatch(/playwright-report/);
});
