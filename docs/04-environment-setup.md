# 04 — Test Environment Setup

How the Playwright + TypeScript project for the Home Loan EMI Calculator is set up, configured and checked.

## 1. Prerequisites

| Tool | Version | Check |
|---|---|---|
| Node.js | ≥ 20 LTS (`.nvmrc` = 20) | `node -v` |
| npm | ≥ 10 | `npm -v` |
| Git | any recent | `git --version` |
| Network | Public internet: emicalculator.net, registry.npmjs.org, cdn.sheetjs.com, Playwright browser CDN | — |

## 2. Install (macOS / Linux / Windows)

```bash
cd "Angelswing - QE Assessment"      # repo root
npm install                          # dependencies (pinned in package.json)
npx playwright install               # Chromium, Firefox, WebKit
# Linux CI only: npx playwright install --with-deps
cp .env.example .env                 # optional overrides
```

## 3. Verify

```bash
npm run test:unit      # 7 oracle unit tests, no browser needed
npm run test:smoke     # opens the live site in Chromium and checks the default EMI
npm run env:info       # Node + Playwright versions for the Test Summary Report
```

Expected: `7 passed` for unit, `1 passed` for smoke.

## 4. Scripts

| Script | Runs |
|---|---|
| `npm test` | Everything: unit + 3 desktop browsers + 2 mobile projects |
| `npm run test:unit` | Formula-oracle unit tests |
| `npm run test:smoke` | `@smoke` in Chromium |
| `npm run test:regression` | Everything tagged `@regression`, in all projects |
| `npm run test:chromium` | Unit + Chromium only (fast local loop) |
| `npm run test:desktop` | Unit + Chromium, Firefox, WebKit |
| `npm run test:mobile` | Pixel 7 + iPhone 14 subset (`@smoke`, `@ui`, `@mobile`) |
| `npm run test:snapshots` | Create / refresh the visual baseline for TC-UI-06 |
| `npm run test:headed` | Chromium with a visible browser |
| `npm run test:ui` | Playwright UI mode |
| `npm run report` | Open the last HTML report |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run codegen` | Playwright codegen on the calculator |

## 5. Folder layout

```
Angelswing - QE Assessment/
├─ docs/                    01-requirements · 02-test-plan · 03-test-cases · 04-environment-setup ·
│                           06-test-summary-report
├─ test-cases/              EMI_Test_Cases.xlsx
├─ tests/
│  ├─ fixtures/test.ts      extended `test` with ads blocked and an opened `emi` page object
│  ├─ pages/EmiPage.ts      page object — the only place that holds selectors
│  ├─ utils/emi.ts          formula + amortization oracle (calendar and financial-year grouping)
│  ├─ utils/format.ts       parseINR, formatINR, close(), parseMonthYear
│  ├─ utils/adblock.ts      third-party host block list
│  ├─ data/loans.json       calculation data matrix D1–D8
│  ├─ utils/assertions.ts   oracle / table / chart comparison helpers
│  ├─ data/test-cases.json  workbook export used by the traceability test
│  ├─ unit/                 emi (TC-REG-01) · traceability (TC-REG-02) · ci (TC-REG-03)
│  └─ specs/                smoke · functional · calculation · chart-table · schedule · export ·
│                           boundary · negative · ui · a11y · compat
├─ evidence/                screenshots and videos for bug reports (git-ignored except curated)
├─ skills/, .claude/skills/ QA skills used to produce this work
├─ playwright.config.ts
├─ package.json · tsconfig.json · .nvmrc · .env.example · .gitignore
└─ .github/workflows/       CI (added by the github-actions-ci step)
```

## 6. Configuration decisions (`playwright.config.ts`)

| Setting | Value | Why |
|---|---|---|
| Projects | `unit`, `chromium`, `firefox`, `webkit`, `mobile-chrome` (Pixel 7), `mobile-safari` (iPhone 14) | Test plan §8 browser and device matrix; mobile runs only `@smoke`, `@ui`, `@mobile` |
| Viewport (desktop) | 1280×720 | Fixed layout for stable slider pixel maths |
| `baseURL` | `https://emicalculator.net` (override with `BASE_URL`) | One place to change the target |
| `locale` / `timezoneId` | `en-IN` / `Asia/Kolkata` | Indian number format; the schedule start month comes from the browser date |
| `retries` | 1 on CI, 0 locally | Absorbs live-site network blips in CI without hiding failures locally |
| `workers` | 4 local, 2 CI | Keeps load on a public third-party site modest (risk R7) |
| Timeouts | test 60 s · expect 10 s · action 15 s · navigation 45 s | The page is heavy and ad-laden even with blocking |
| Evidence | trace, video and screenshot kept on failure | Bug-report evidence without bloating passing runs |
| `acceptDownloads` | true | Excel / PDF checks |
| Reporters | list · HTML (`playwright-report/`) · JUnit (`results/junit.xml`) | Local reading, CI artifacts, CI test summaries |

## 7. Stabilising the live site

**Ad and tracker blocking** (`tests/utils/adblock.ts`, applied to every browser context by the fixture). These hosts were observed on the page on 2026-10-03 and are not part of the calculator:

`pagead2.googlesyndication.com`, `googleads.g.doubleclick.net`, `ep1/ep2.adtrafficquality.google`, `fundingchoicesmessages.google.com` (consent messaging), `www.googletagmanager.com`, `analytics.google.com`, `secure.gravatar.com`.

Google Fonts, jQuery UI and Highcharts are served first-party and stay allowed. Set `BLOCK_ADS=0` to run with ads, for example to reproduce a user-facing layout issue.

**Waiting:** `EmiPage.open()` waits until the EMI has a digit **and** the Highcharts year-wise chart has its 3 series. There are no fixed sleeps.

**Date dependence:** the schedule starts at the current month. Specs read the start month from `#startmonthyear` and pass it to the oracle (`yearlySchedule`), so expectations stay correct whatever the run date.

## 8. Selector map (verified on the live page, 2026-10-03)

| Element | Selector |
|---|---|
| Amount / rate / tenure box | `#loanamount` · `#loaninterest` · `#loanterm` |
| Sliders (jQuery UI) | `#loanamountslider` · `#loaninterestslider` · `#loantermslider` → `.ui-slider-handle` |
| Yr / Mo | `label:has(#loanyears)` · `label:has(#loanmonths)` |
| EMI / total interest / total payment | `#emiamount p span` · `#emitotalinterest p span` · `#emitotalamount p span` |
| Year rows | `#emipaymenttable tr.yearlypaymentdetails` (month rows: `tr.monthlypaymentdetails`) |
| Charts (Highcharts) | `renderTo.id` = `emipiechart`, `emibarchart` (series Interest, Principal, Balance) |
| Start month / year format | `#startmonthyear` · `#yearformat` |
| Downloads / share | `a.ecaldownloadexcel` · `a.ecaldownloadpdf` · `a.ecalshare` |

Two selectors in the original skill template were out of date and are fixed here: the year-row class is `yearlypaymentdetails`, not `yearlypaymentsrow`, and the year-wise chart is located through `renderTo.id`.

## 9. Environment record (fill in from `npm run env:info` after the first local run)

| Item | Value |
|---|---|
| OS | macOS ______ |
| Node.js | ______ |
| @playwright/test | 1.63.0 |
| Chromium / Firefox / WebKit | ______ / ______ / ______ (bundled with Playwright 1.63.0) |
| Date of first green smoke run | 2026-10-03 (all 6 projects) |

## 10. Verification status

| Check | Result |
|---|---|
| `tsc --noEmit` | Pass |
| `npm run test:unit` | **7 / 7 pass** — including an exact reproduction of every number in the brief's year-wise table (start month Feb 2026) |
| `playwright test --list` | 12 tests listed across 6 projects |
| `npm test` on macOS against the live site (2026-10-03) | **12 / 12 pass in 12.6 s** — 7 unit + smoke on Chromium, Firefox, WebKit, Pixel 7 and iPhone 14 |

## 11. Troubleshooting

| Symptom | Fix |
|---|---|
| `npm install` fails on `xlsx` | The package comes from the SheetJS CDN (the npm-registry copy, 0.18.5, is outdated and has known advisories). Allow `cdn.sheetjs.com`, or as a last resort `npm i -D xlsx@0.18.5`. |
| `browserType.launch: Executable doesn't exist` | Run `npx playwright install`. |
| Clicks intercepted / timeouts on load | Check that `BLOCK_ADS` is not `0`; a new ad host may need adding to `BLOCKED_HOSTS`. |
| Year-wise values differ from yesterday | Expected — the start month moved. Specs must use `emi.startMonth()`, never hard-coded years. |
| WebKit download test flaky on macOS | Re-run with `--project=webkit --retries=1`; record it as an environment issue if it persists. |
