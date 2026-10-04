# Angelswing QE Assessment — Home Loan EMI Calculator

[![Playwright Tests](https://github.com/rachit474/angelswing-qe-assessment/actions/workflows/playwright.yml/badge.svg)](https://github.com/rachit474/angelswing-qe-assessment/actions/workflows/playwright.yml)

Test plan, test cases, Playwright + TypeScript automation and GitHub Actions CI for the
Home Loan EMI Calculator at **https://emicalculator.net/**.

**Author:** Sudeep Ghimiray (QA Engineer)

Every number the site shows is checked against an **independent formula oracle** written in the test
code: the EMI, the totals, the pie chart, the year-wise chart, the schedule table and the downloaded Excel file.

| | |
|---|---|
| Test cases | 103 designed · **96 automated (93 %)** · 7 manual checklist items |
| Test runs per full suite | 296 across 6 Playwright projects (unit, Chromium, Firefox, WebKit, Pixel 7, iPhone 14) |
| Latest local run | 296 passed, of which 12 are expected failures that track the 4 known product bugs |
| Product bugs found | 4 (BUG-001 … BUG-004), see [Known product defects](#known-product-defects) |

---

## Contents

1. [What is automated](#1-what-is-automated)
2. [Architecture](#2-architecture)
3. [Project structure](#3-project-structure)
4. [Execution steps](#4-execution-steps)
5. [Regression strategy](#5-regression-strategy)
6. [CI/CD](#6-cicd)
7. [Deliverables](#7-deliverables)
8. [Known product defects](#known-product-defects)
9. [Known limitations](#9-known-limitations)

---

## 1. What is automated

The four tasks in the brief, and where they live:

| Brief task | What the tests do | Spec | Key cases |
|---|---|---|---|
| **a.** Set loan amount, interest and tenure **with the sliders** | Drag each jQuery UI slider handle, fine-tune with arrow keys, then assert the text box, the handle position and the outputs | `functional.spec.ts`, `boundary.spec.ts` | TC-FUN-02/05/08, TC-BVA-01…14 |
| **b.** Check the EMI after recalculation | Compare EMI, total interest, total payment and pie % with the formula for a data matrix (D1–D8), slider and typed input, Yr and Mo modes, plus 20 seeded random loans | `calculation.spec.ts` | TC-CAL-01…13 |
| **c.** Compare the year-wise **chart with the table** | Read the Highcharts series (Principal, Interest, Balance) and compare every year with the table row; also after slider changes, in financial-year mode and through the hover tooltip | `chart-table.spec.ts`, `schedule.spec.ts` | TC-CHT-01…07, TC-SCH-01…10 |
| **d.** **Download the Excel file** and check it | Capture the download, parse it with SheetJS, then check inputs, EMI, headers, empty or error cells and every monthly row against the UI | `export.spec.ts` | TC-EXP-01…06 |

Also automated: negative input (`negative.spec.ts`), UI and responsive layout, visual snapshot and
load/recalculation timing (`ui.spec.ts`), accessibility with axe and keyboard (`a11y.spec.ts`),
cross-browser/device core flow (`compat.spec.ts`) and CI/traceability checks (`tests/unit`).

Manual only (7): TC-UI-02, 03, 09 (labels, pie legend, expand control), TC-A11Y-04, 06 (focus
indicator, colour contrast), TC-EXP-07 (Share link reopens the same loan) and TC-FUN-17 (returning
to the Home Loan tab).

---

## 2. Architecture

```
                         ┌─────────────────────────────────────────────────────────┐
  tests/specs/*.spec.ts  │  One file per test type: functional, calculation,       │
  (what to check)        │  chart-table, schedule, export, boundary, negative,     │
                         │  ui, a11y, compat, smoke                                │
                         └───────────────┬───────────────────────┬─────────────────┘
                                         │ uses                  │ asserts with
                                         ▼                       ▼
  tests/fixtures/test.ts   ┌──────────────────────────┐   ┌──────────────────────────────┐
  (ad-blocking + opened    │ tests/pages/EmiPage.ts   │   │ tests/utils/                 │
   page object per test)   │ Page Object: the ONLY    │   │  emi.ts        formula oracle│
                           │ place with selectors.    │   │                + amortization│
                           │ setBySlider · setByTyping│   │  assertions.ts oracle checks │
                           │ readOutputs · readTable  │   │  format.ts     ₹ / INR parser│
                           │ readBarChart · readPie   │   │  adblock.ts    blocked hosts │
                           │ downloadExcel · settle() │   └──────────────▲───────────────┘
                           └────────────┬─────────────┘                  │
                                        │ drives                         │ expected values
                                        ▼                                │
                           https://emicalculator.net        tests/data/loans.json (D1–D8)
                           (jQuery UI sliders, Highcharts,  tests/data/test-cases.json (traceability)
                            SheetJS Excel, datepicker)

  playwright.config.ts ── projects: unit · chromium · firefox · webkit · mobile-chrome · mobile-safari
                     └─ reporters: list · HTML (playwright-report/) · JUnit (results/junit.xml)

  .github/workflows/playwright.yml ── runs the suite in the Playwright container
                                   └─ uploads report + traces, publishes HTML report to GitHub Pages
```

| Layer | Responsibility |
|---|---|
| **Specs** | Describe behaviour per test type. No selectors, no maths. Each title starts with its TC-ID so results trace back to `EMI_Test_Cases.xlsx`. |
| **Fixture** (`tests/fixtures/test.ts`) | Blocks ad/analytics hosts for every test and hands each test an opened `EmiPage`. |
| **Page Object** (`EmiPage`) | All locators and user actions. Readers return plain numbers (₹ parsed). Reads chart data from `Highcharts.charts[]` and parses the downloaded Excel. `settle()` waits until inputs, outputs, table and chart stop changing, so assertions never read a half-updated page. |
| **Oracle** (`tests/utils/emi.ts`) | `EMI = P·r·(1+r)^n / ((1+r)^n − 1)` with `r = annual% / 12 / 100`. Builds the full monthly amortization from the **start month read from the page**, grouped by calendar or financial year. Expected values are always computed, never copied from the UI. |
| **Assertions** (`tests/utils/assertions.ts`) | Shared checks: outputs vs oracle (EMI ±₹1, totals ±₹2), table vs oracle, chart vs table, sanity (no NaN, no negatives). |
| **Test data** (`tests/data`) | Calculation matrix D1–D8 and the exported test-case list used by the traceability test. |
| **Unit project** (`tests/unit`) | Runs first, without a browser: tests the oracle against the brief's screenshot and live values, checks that every automated test case has a test and every P1 core case is tagged `@regression`, and checks the CI workflow. |

### Design decisions

- **Independent oracle, not golden values.** A wrong product can't pass by matching a value that was recorded from the product itself. The oracle has its own unit tests, so a wrong oracle can't hide a wrong product either.
- **Sliders are really dragged.** The handles are jQuery UI `<span>`s, not `<input type=range>`. Tests drag by a computed pixel offset, fine-tune with arrow keys and then assert the text box value.
- **Date-independent schedule.** The schedule starts in the current month, so year-wise numbers change every month. The oracle reads the start month from the page; timezone is pinned to Asia/Kolkata and locale to en-IN.
- **Stable on a live site.** Ads, consent and analytics hosts are blocked (`BLOCK_ADS=1`), no fixed sleeps, `settle()` plus `expect.poll` for recalculation, 1 retry on CI only, 2 workers on CI to keep load on the site modest.
- **Known bugs stay visible.** Tests that hit a confirmed product bug are marked `test.fail()` with the bug ID. They show as *expected to fail*; the day the site is fixed they turn red, telling you to remove the marker.
- **Evidence on failure.** Trace, video and screenshot are kept for every failed test.

---

## 3. Project structure

```
.
├─ .github/workflows/playwright.yml   CI pipeline
├─ docs/                01 requirements · 02 test plan · 03 test cases · 04 environment setup ·
│                       06 test summary report
├─ tests/
│  ├─ specs/            UI tests by type (functional, calculation, chart-table, schedule,
│  │                    export, boundary, negative, ui, a11y, compat, smoke)
│  │  └─ ui.spec.ts-snapshots/        visual baselines (per browser and OS)
│  ├─ unit/             oracle, traceability and CI checks (no browser)
│  ├─ pages/EmiPage.ts  Page Object
│  ├─ fixtures/test.ts  ad-blocking + page object fixture
│  ├─ utils/            emi.ts (oracle) · assertions.ts · format.ts · adblock.ts
│  └─ data/             loans.json (D1–D8) · test-cases.json
├─ playwright.config.ts
├─ package.json · package-lock.json · tsconfig.json · .nvmrc (Node 20)
└─ .env.example         copy to .env to override defaults
```

Generated (git-ignored): `playwright-report/`, `test-results/`, `results/junit.xml`.

---

## 4. Execution steps

### Prerequisites

- Node.js 20 or later (`.nvmrc` → `nvm use`)
- Git, and about 1 GB of disk for the Playwright browsers

### Setup

```bash
git clone https://github.com/rachit474/angelswing-qe-assessment.git
cd angelswing-qe-assessment
npm ci
npx playwright install --with-deps
cp .env.example .env        # optional; defaults work without it
```

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `BASE_URL` | `https://emicalculator.net` | Site under test |
| `BLOCK_ADS` | `1` | `0` lets ads, consent and analytics load (slower, flakier) |
| `LOAD_BUDGET_MS` | `5000` locally, `10000` on CI | Page-load limit for TC-UI-08 |
| `SEED` | time-based | Re-run the random loans of TC-CAL-13 exactly (seed is printed in the report) |
| `RANDOM_CASES` | `20` | Number of random loans in TC-CAL-13 |

### Run

| Goal | Command | Time (local) |
|---|---|---|
| Everything, all browsers and devices | `npm test` | ~10–15 min |
| Quick health check | `npm run test:smoke` | < 1 min |
| Oracle and traceability only | `npm run test:unit` | seconds |
| Regression tier, all browsers | `npm run test:regression` | ~5 min |
| Desktop browsers only | `npm run test:desktop` | |
| Phones only (Pixel 7, iPhone 14) | `npm run test:mobile` | |
| One browser | `npx playwright test --project=firefox` | |
| One test case | `npx playwright test -g "TC-CAL-04"` | |
| One type of test | `npx playwright test tests/specs/export.spec.ts` | |
| Watch it run | `npm run test:headed` | |
| Interactive runner | `npm run test:ui` | |
| Open the HTML report | `npm run report` | |
| Type-check | `npm run typecheck` | |

### Debugging a failure

```bash
# one worker, no retries, full trace, visible browser
npx playwright test -g "TC-CHT-02" --project=webkit --headed --workers=1 --retries=0 --trace=on

# replay a trace step by step
npx playwright show-trace test-results/<test-folder>/trace.zip

# reproduce a random-input failure from its seed
SEED=123456 npx playwright test -g "TC-CAL-13"
```

### Visual baselines

TC-UI-06 compares a screenshot with a stored baseline. Baselines differ per browser **and** per OS
(`-darwin`, `-linux`). To (re)create them:

```bash
npm run test:snapshots                                   # on your machine
docker run --rm -v "$(pwd)":/work -w /work mcr.microsoft.com/playwright:v1.63.0-noble \
  sh -c "npm ci && npx playwright test -g 'TC-UI-06' --project=chromium --project=firefox --project=webkit --update-snapshots"
                                                         # Linux baselines for CI
```

Baselines for macOS (`-darwin`) and Linux (`-linux`, used by CI) are committed. If a baseline is
missing, the test skips itself on CI. After running the Docker command, run `npm ci` again on your
Mac, because it replaced `node_modules` with Linux packages.

---

## 5. Regression strategy

*Brief item 4a: how to design a regression suite for the EMI calculation logic.*

### 5.1 Principle: an independent oracle

Expected results come from `tests/utils/emi.ts`, a separate implementation of the EMI formula and the
monthly amortization. Nothing expected is recorded from the UI (the one exception is the brief's
default anchor, 50 L / 9 % / 20 yr → ₹44,986, which also validates the oracle). Golden values captured
from the product would silently accept a regression; a formula can't.

### 5.2 Layers, cheapest first

| Layer | What it proves | Where |
|---|---|---|
| 1. Oracle unit tests | The oracle matches the brief's screenshot, live values and its own invariants; edge inputs give no NaN/∞ | `tests/unit/emi.spec.ts` |
| 2. Calculation | Summary EMI, totals and pie % equal the oracle for every data row | `calculation.spec.ts` |
| 3. Schedule | Every year row equals the oracle's amortization, for calendar and financial years | `schedule.spec.ts` |
| 4. Consistency | Chart = table year by year; Excel = UI, month by month | `chart-table.spec.ts`, `export.spec.ts` |
| 5. Input paths | The same loan entered by slider, keyboard, typing or Yr/Mo switch gives the same result | `functional.spec.ts`, `boundary.spec.ts` |

If layer 1 fails, nothing else is trusted, which is why the `unit` project runs first.

### 5.3 Test data selection

| Technique | Data |
|---|---|
| Representative / anchor | D1 default 50 L / 9 % / 20 yr (the brief's screenshot) |
| Boundary value analysis | min, min + step, max − step, max for each input (amount 0 → 2 Cr, rate 5 → 20 %, tenure 0 → 30 yr, 1 → 360 months) |
| Equivalence partitions | Slider vs typed input, Yr vs Mo, integer vs decimal rate, half-year tenure, typed above slider max |
| Risk-based | Max-everything loan (largest interest, rounding pressure), 1-month loan, decimal rates like 8.65 % |
| Randomised, reproducible | 20 seeded random loans per run; the seed is printed so any failure re-runs exactly |

The matrix lives in `tests/data/loans.json` (D1–D8), so adding a regression case is one JSON line.

### 5.4 Invariants checked on every loan

- EMI within ±₹1 of the formula; total payment = EMI × n and total interest within ±₹2
- Pie percentages = principal / total and interest / total, summing to 100 %
- Every table row: total payment = principal + interest
- Balance falls every year and ends at ₹0; "Loan Paid To Date" reaches 100 %
- Sum of yearly principal = loan amount; sum of yearly interest = total interest
- First and last calendar years are partial according to the start month
- Chart values = table values; Excel rows = UI rows

### 5.5 Tiers and tags

| Tier | Selection | When it runs | Goal |
|---|---|---|---|
| `@smoke` | Page loads, defaults, EMI correct, charts and table present, core flow per browser/device | Every push, first | Is the site up and the suite healthy? |
| `@regression` | Every P1 calculation, chart, schedule, export and boundary case (enforced by the traceability test, TC-REG-02) | Every push and every weekday | Has the EMI logic or any view of it changed? |
| `@nightly` | Seeded random loans (TC-CAL-13) | Scheduled run | Breadth beyond the fixed matrix |
| Full suite | Everything incl. negative, UI, visual, a11y, mobile | Scheduled run and before release | Complete picture |

### 5.6 Triggers

Run the regression tier on every code change to the suite, daily against production (the site can
change without notice), and on any announced change to the formula, rounding, the default values or
the schedule start month.

### 5.7 Maintenance

- Selectors only in `EmiPage`: a DOM change is a one-file fix.
- Data in JSON, expectations computed: new loans need no new expected values.
- Every test title carries its TC-ID; `tests/unit/traceability.spec.ts` fails if an automated case loses its test or a P1 case loses its `@regression` tag.
- Flaky tests are fixed or quarantined with an issue, never silently retried locally (retries are CI-only).
- Confirmed product bugs are marked `test.fail()` with the bug ID, so they stay tracked without turning the pipeline red.

### 5.8 Reporting

HTML report with trace, video and screenshot for every failure; JUnit XML for CI dashboards; the
HTML report is published to GitHub Pages after each run on `main`.

---

## 6. CI/CD

Workflow: [`.github/workflows/playwright.yml`](.github/workflows/playwright.yml)

| | |
|---|---|
| Triggers | Push to `main`/`master` · weekdays at 11:15 UTC (17:00 Nepal time) · manual **Run workflow** |
| Runner | `ubuntu-latest` inside `mcr.microsoft.com/playwright:v1.63.0-noble` (browsers preinstalled; version checked against `package.json` by TC-REG-03) |
| Steps | checkout → Node with npm cache → `npm ci` → `npm test` |
| Settings | `BASE_URL` and `BLOCK_ADS` come from repository secrets, with the defaults above as fallback; `CI=true` turns on 1 retry, 2 workers and the 10 s load budget |
| Artifacts | `playwright-report` (HTML) and `test-results` (traces, videos, screenshots) on every run |
| Report hosting | HTML report published to the `gh-pages` branch and served by GitHub Pages: `https://rachit474.github.io/angelswing-qe-assessment/` |

### One-time setup

1. **Settings → Secrets and variables → Actions**: add `BASE_URL` (`https://emicalculator.net`) and `BLOCK_ADS` (`1`). Optional; the defaults are used if they're missing.
2. **Settings → Actions → General → Workflow permissions**: *Read and write*.
3. Run the workflow once, then **Settings → Pages**: source *Deploy from a branch*, branch `gh-pages`, folder `/ (root)`.

GitHub Pages on a **private** repository needs a paid GitHub plan. On a free plan, download the
`playwright-report` artifact from the run page and open `index.html`.

---

## 7. Deliverables

| # | Submission item (from the brief) | Location |
|---|---|---|
| 1 | Test Plan | `docs/02-test-plan.md` (requirements analysis in `docs/01-requirements.md`) |
| 2 | Test cases | `test-cases/EMI_Test_Cases.xlsx` (103 cases + RTM sheet), `docs/03-test-cases.md` |
| 2 | Automation scripts | `tests/`, `playwright.config.ts` (this repository) |
| 3 | Bug reports | `output/EMI_Bug_Reports.docx` (one page per bug) and `output/EMI_Issue_Tracker.xlsx` |
| 4 | Test Summary Report (with recommendations) | `docs/06-test-summary-report.md` — available: results by type and browser, defect summary, coverage, 12 recommendations, exit-criteria check |
| 5 | README | this file |
| 6 | CI setup | `.github/workflows/playwright.yml` |

`docs/` (requirements, Test Plan, test cases, environment setup, Test Summary Report) is part of
this repository. `test-cases/` and `output/` are kept out of the Git repository and are included in
the submission zip.

---

## Known product defects

| Bug | Category | Summary | Tracked by |
|---|---|---|---|
| BUG-001 | Functional | Interest typed as `9..5` turns every output into `NaN` | TC-NEG-09 |
| BUG-002 | Validation | Loan amount `-500000` is silently accepted as ₹5,00,000 | TC-NEG-02 |
| BUG-003 | Validation | `1e7` becomes ₹17 and `50L` becomes ₹50 with no warning | TC-NEG-06 |
| BUG-004 | Accessibility | Slider handles expose no role, name or value (WCAG 4.1.2); radio buttons read "loanyears"/"loanmonths" | TC-A11Y-05 |

These four tests are marked expected-to-fail in Chromium, Firefox and WebKit (12 runs). Full reports,
evidence and reproduction rates are in `output/EMI_Bug_Reports.docx`.

---

## 9. Known limitations

- **Live third-party site.** There's no staging environment; DOM, defaults or ads can change without notice. The smoke test and the Page Object keep the impact small.
- **Date-dependent schedule.** Year-wise values shift every month; handled by reading the start month from the page.
- **Network-dependent timing.** TC-UI-08 measures real page load. CI runners sit far from the site and load in 5–7 s against 1.3–1.5 s locally, hence the 10 s CI budget. The report shows a warning whenever a load is above the 5 s requirement.
- **Visual baselines are per OS.** TC-UI-06 has `-darwin` and `-linux` baselines; regenerate both after an intended UI change (see [Visual baselines](#visual-baselines)).
- **WebKit is slowest on shared CI runners.** In the latest CI run (294 passed, 2 failed) both failures were WebKit timing: TC-UI-07 measured 552–905 ms against 500 ms, and TC-CAL-10 hit the 60 s test timeout. Neither is a product defect; both pass locally and in Chromium and Firefox on CI.
- **Mobile chart hidden by design.** Below 480 px the site hides the year-wise chart; mobile tests check the table instead (TC-UI-04).
- **Scope.** PDF content, Share links, other calculators, load/security testing and screen-reader testing are out of scope or manual (see the Test Plan §3).
