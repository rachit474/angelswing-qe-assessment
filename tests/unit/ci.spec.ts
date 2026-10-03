import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

// TC-REG-03 — GitHub Actions runs the suite on push, on a weekday schedule and on demand,
// keeps the report as an artifact and publishes it to GitHub Pages.
// Static check of the workflow file; the live run is verified in the repository's Actions tab.

const root = path.resolve(__dirname, '../..');
const workflow = path.join(root, '.github/workflows/playwright.yml');

test('TC-REG-03 @ci @unit GitHub Actions workflow runs Playwright and publishes the report', () => {
  test.skip(!fs.existsSync(workflow), 'CI workflow not added yet');
  const yml = fs.readFileSync(workflow, 'utf8');
  expect.soft(yml, 'triggers on push').toMatch(/^\s*push:/m);
  expect.soft(yml, 'nightly / weekday schedule').toMatch(/schedule:\s*\n\s*-\s*cron:/m);
  expect.soft(yml, 'manual trigger').toMatch(/^\s*workflow_dispatch:/m);
  expect.soft(yml, 'clean install from lockfile').toContain('npm ci');
  expect.soft(yml, 'runs the suite').toMatch(/npm test|npx playwright test/);
  expect.soft(yml, 'BASE_URL from secrets').toMatch(/BASE_URL:\s*\$\{\{\s*secrets\.BASE_URL/);
  expect.soft(yml, 'uploads the report').toContain('actions/upload-artifact');
  expect.soft(yml, 'publishes to GitHub Pages').toContain('actions-gh-pages');

  // container image must match the installed Playwright version, or browsers will be missing
  const image = yml.match(/mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)/)?.[1];
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const installed = String(pkg.devDependencies['@playwright/test']).replace(/^[^\d]*/, '');
  if (image) expect(image, 'container image version = @playwright/test version').toBe(installed);
});
