# 02 — Test Plan: Home Loan EMI Calculator

*Trimmed IEEE 829 / ISO/IEC/IEEE 29119-3 structure*

## 1. Document control

| Field | Value |
|---|---|
| Document | Test Plan — Home Loan EMI Calculator |
| Application under test | https://emicalculator.net/ (Home Loan tab) |
| Version | 1.2 |
| Date | 2026-10-03 |
| Author | Sudeep Ghimiray (QA Engineer) |
| Reviewers | Angelswing assessment panel |
| Input | `docs/01-requirements.md` (52 requirements, 30 × P1) |

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-10-03 | Requirements baseline |
| 1.0 | 2026-10-03 | First complete plan |
| 1.1 | 2026-10-03 | §5.4 updated with actual test-case counts |
| 1.2 | 2026-10-04 | §9, §10, §14 paths updated to the delivered repository layout |

---

## 2. Introduction and objective

The EMI Calculator takes a **home loan amount, an annual interest rate and a tenure** (each set by slider or typed in). It instantly shows the **monthly EMI, total interest and total payment**, a **principal-vs-interest pie chart**, a **year-wise bar/line chart**, a **year-wise amortization table** and **Excel/PDF downloads**.

The plan aims to give confidence that:

1. **The EMI and its totals are mathematically correct** for any valid input, measured against an independent formula oracle written in test code.
2. **Every view of the result agrees**: summary, pie, chart, table and Excel file show the same numbers year by year.
3. **Inputs behave predictably**: slider ↔ text box stay in sync, Yr/Mo converts correctly, and boundary or invalid values are handled without broken output.
4. **The page is usable** across major browsers, on mobile, and with basic accessibility.
5. **A repeatable, automated regression suite** runs in CI to protect the calculation logic.

---

## 3. Scope

### 3.1 In scope

| Area | Items |
|---|---|
| Inputs | Loan amount, interest rate, tenure — slider and text box, Yr/Mo toggle, schedule start month, calendar/financial-year switch |
| Calculation | EMI, total payment, total interest, monthly amortization |
| Outputs | Summary values, pie chart % |
| Schedule | Year-wise table, month expansion, row/column consistency |
| Chart | Year-wise Principal / Interest / Balance chart vs. table |
| Export | Excel download and content checks; PDF and Share as smoke checks only |
| Non-functional | Cross-browser (Chromium, Firefox, WebKit), responsive (375 / 768 / 1280 px), accessibility (WCAG 2.1 AA basics), perceived responsiveness |
| Tabs | Personal / Car loan tabs — smoke check only (defaults load, calculator works) |

### 3.2 Out of scope

| Item | Reason |
|---|---|
| Other calculators and pages on the site | Not in the brief |
| Ads, analytics, comments form, third-party widgets | Not owned by the app; blocked in automation |
| Load, stress and security testing | Public production site; no permission or environment for it |
| PDF content validation | Brief asks only for Excel checks |
| Personal / Car loan detailed testing | Brief names the Home Loan calculator |
| Backend / API / unit testing | Black-box; no source code access |

---

## 4. Test items and features

| Feature | Requirement IDs | Priority mix | Brief item |
|---|---|---|---|
| F1 Inputs and sync | REQ-INP-01 … 13 | 10 × P1 | B-3a |
| F2 EMI calculation | REQ-CALC-01 … 07 | 6 × P1 | B-3b |
| F3 Summary and pie | REQ-OUT-01 … 03 | 1 × P1 | B-3b |
| F4 Schedule table | REQ-SCH-01 … 08 | 4 × P1 | B-3c |
| F5 Year-wise chart | REQ-CHT-01 … 06 | 5 × P1 | B-3c |
| F6 Export / share | REQ-EXP-01 … 06 | 3 × P1 | B-3d |
| F7 Loan tabs | REQ-TAB-01 … 02 | — | — |
| F8 Non-functional, regression, CI | REQ-NFR-01 … 07 | 1 × P1 | B-4, B-5 |

Full requirement text and traceability live in `01-requirements.md` §4 and §8.

---

## 5. Approach and strategy

### 5.1 Test levels and types

Testing is **black-box, system level** against the live site, risk-based: calculation and data-consistency carry the most weight.

| Type | What | Technique | Manual / Auto | Tool |
|---|---|---|---|---|
| Functional | Slider ↔ text box sync, Yr/Mo, start month, FY switch, expand rows | Use cases, state transition | Both | Playwright |
| Calculation (oracle) | EMI, totals, pie %, amortization vs. formula | Data-driven; independent oracle in `tests/utils/emi.ts` | Auto | Playwright + TS |
| Chart ↔ Table | Per-year principal, interest, balance | Read Highcharts series vs. DOM table | Auto | Playwright |
| Export | Excel downloads, structure, values = UI | File parsing | Auto | Playwright + `xlsx` |
| Boundary | Min, min+step, max−step, max per input | BVA | Auto | Playwright |
| Negative | Letters, symbols, negative, empty, > max, paste huge numbers | Equivalence partitioning, error guessing | Manual first, then auto | Playwright |
| UI / UX | Labels, INR formatting, alignment, tooltips, usability heuristics | Checklist, visual snapshot | Both | `toHaveScreenshot` |
| Accessibility | axe scan, keyboard on sliders, labels, focus, contrast | WCAG 2.1 AA checklist | Both | `@axe-core/playwright` |
| Compatibility | Chromium, Firefox, WebKit, Pixel 7 and iPhone 14 viewports | Config matrix | Auto | Playwright projects |
| Exploratory | Timeboxed charters (inputs abuse, export, mobile) | Session-based | Manual | Browser + notes |
| Regression | P1 calculation, chart/table and export cases, tagged `@regression` | Risk-based selection | Auto | GitHub Actions |

### 5.2 Calculation oracle

- `EMI = P·r·(1+r)^n / ((1+r)^n − 1)`, where `r = annual% / 12 / 100` and `n = months`.
- The oracle builds the full month-by-month amortization from the **start month shown on the page**, then groups it by calendar or financial year. That way, year-wise expectations never depend on the run date.
- **Tolerances**: EMI ±₹1; totals ±₹2 (they come from the unrounded EMI); year rows ±₹1; percentages ±0.01.
- The oracle has its own unit tests (default case: 50L / 9 % / 20 yr → 44,986 / 1,07,96,711), so a wrong oracle cannot hide a wrong product.

### 5.3 Automation design (summary; full detail in README)

- **Playwright + TypeScript**, with a Page Object (`EmiPage`) as the only place that holds locators.
- **Sliders**: jQuery-UI handles have no native range input. Drag by computed pixel offset, fine-tune with arrow keys, then assert the text box value (the brief requires the slider path).
- **Chart data** is read from `Highcharts.charts[]` series. A tooltip hover spot-check covers what the user sees.
- **Excel**: `page.waitForEvent('download')`, then parse with `xlsx` and compare to the UI table.
- **Stability**: ad and analytics domains are blocked with `page.route`; tests wait for chart render; no fixed sleeps.
- **Reporting**: Playwright HTML report + JUnit, with trace/video/screenshot kept on failure.

### 5.4 Test volume (from `03-test-cases.md`)

| Type | Cases | P1 | Automated |
|---|---|---|---|
| Functional | 17 | 12 | 16 |
| Calculation | 13 | 11 | 13 |
| Chart ↔ Table | 7 | 5 | 7 |
| Schedule table | 10 | 5 | 10 |
| Export | 7 | 4 | 6 |
| Boundary | 14 | 10 | 14 |
| Negative | 13 | 4 | 13 |
| UI / UX | 9 | 0 | 6 |
| Accessibility | 6 | 0 | 4 |
| Compatibility | 4 | 0 | 4 |
| Regression / CI | 3 | 2 | 3 |
| **Total** | **103** | **53** | **96 (93 %)** |

Negative cases are run by hand first to learn the actual behaviour, then automated against it.

---|---|---|
| Functional | 14 | 12 |
| Calculation | 10 (8 data rows + 2 rules) | 10 |
| Chart ↔ Table | 5 | 5 |
| Schedule | 8 | 7 |
| Export | 6 | 4 |
| Boundary | 10 | 10 |
| Negative | 10 | 6 |
| UI / UX | 8 | 3 |
| Accessibility | 5 | 2 |
| Compatibility | 4 | 4 |
| **Total** | **≈ 80** | **≈ 63 (≈ 79 %)** |

---

## 6. Entry and exit criteria

| | Criteria |
|---|---|
| **Entry** | Site reachable · requirements baselined (`01-requirements.md`) · test cases reviewed · Playwright environment installed and smoke test green · formula oracle unit tests passing |
| **Exit** | 100 % of P1 test cases executed · calculation, chart ↔ table and Excel suites **100 % pass** (or every failure logged as a product defect with evidence) · ≥ 95 % of all planned cases executed · **0 open Critical / High defects without a documented decision** · every requirement traced to ≥ 1 test case and every P1 requirement to ≥ 1 automated test · CI pipeline green on the main branch · Test Summary Report delivered |

---

## 7. Suspension and resumption

| Suspend when | Resume when |
|---|---|
| Site down or unreachable for > 30 min | Site responds and smoke test passes |
| Site redesign / DOM change breaks > 30 % of locators | Page Object updated, smoke + calculation suite green |
| A Critical defect blocks the core flow (EMI not shown or always wrong) | Defect logged; testing continues on unaffected areas or the fix is observed |
| Ads or consent overlays block interaction in > 20 % of runs | Blocking rules updated; flaky rate < 5 % |

---

## 8. Test environment

| Item | Value |
|---|---|
| Environment | Public production — https://emicalculator.net/ (no staging available) |
| Local OS | macOS (exact version recorded at setup) |
| CI runner | GitHub Actions `ubuntu-latest` |
| Runtime | Node.js 20 LTS, npm |
| Framework | `@playwright/test` (latest stable at setup; pinned in `package.json`) with TypeScript |
| Browsers | Chromium, Firefox, WebKit (Playwright-bundled versions, recorded in the report) |
| Devices / viewports | Desktop 1280×720 and 1920×1080 · tablet 768×1024 · Pixel 7 · iPhone 14 |
| Libraries | `@axe-core/playwright`, `xlsx` (SheetJS), optional `allure-playwright` |
| Network | Normal broadband; ad and analytics domains blocked in automation |
| Locale / time | en-IN number format; Asia/Kolkata timezone pinned in config (schedule start month depends on date) |

Exact browser and Playwright versions are captured from `npx playwright --version` in the Test Summary Report.

---

## 9. Test data

| Set | Data | Used for |
|---|---|---|
| Default | ₹50,00,000 / 9 % / 20 yr → EMI ₹44,986, interest ₹57,96,711, total ₹1,07,96,711, pie 46.3 / 53.7 | Smoke, regression anchor (matches brief) |
| Calculation matrix | D1–D8 in `01-requirements.md` §7 (min/max, decimal rate, month mode, half-year, typed > max) | Data-driven oracle tests |
| Boundaries | Amount 0 / 1,00,000 / 1,99,00,000 / 2,00,00,000 · rate 5 / 5.25 / 19.75 / 20 · tenure 0 / 0.5 / 29.5 / 30 yr and 1 / 360 mo | BVA |
| Invalid | `abc`, `-500000`, empty, `1e9`, `9..5`, `₹`, spaces, pasted 20-digit number | Negative |
| Random | Seeded random (P, r, n) within ranges, 20 per nightly run | Regression breadth (seed logged so failures reproduce) |

Data lives in `tests/data/loans.json`; expected values are always **computed by the oracle**, never hard-coded, except for the default anchor.

---

## 10. Deliverables

| # | Deliverable | Location |
|---|---|---|
| 1 | Requirement analysis | `docs/01-requirements.md` |
| 2 | **Test Plan** (this document) | `docs/02-test-plan.md` |
| 3 | **Test cases**, grouped by type | `test-cases/EMI_Test_Cases.xlsx`, `docs/03-test-cases.md` |
| 4 | **Automation scripts** | `tests/` (specs, unit, pages, fixtures, utils, data), `playwright.config.ts` |
| 5 | **Bug reports** | `output/EMI_Bug_Reports.docx` (one page per bug), `output/EMI_Issue_Tracker.xlsx` (submission zip) |
| 6 | Coverage / RTM | `RTM` sheet in `test-cases/EMI_Test_Cases.xlsx`; summary in `docs/06-test-summary-report.md` §6 |
| 7 | **Test Summary Report** with recommendations | `docs/06-test-summary-report.md` |
| 8 | **README** (architecture, regression strategy, how to run) | `README.md` |
| 9 | **CI** | `.github/workflows/playwright.yml` |
| 10 | Submission | Git repository + zip |

---

## 11. Schedule

| Day | Activity | Output |
|---|---|---|
| D1 | Requirement analysis, exploratory session, test plan | `01`, `02` |
| D1–D2 | Test design (cases by type, data matrix) | `03`, test-case sheet |
| D2 | Environment setup, Page Object, oracle + unit tests | Repo scaffold, smoke green |
| D2–D3 | Automation: sliders → EMI oracle → chart ↔ table → Excel → boundary/negative → a11y/visual | Specs |
| D3 | Manual and exploratory execution, cross-browser runs, defect logging | Results, bugs |
| D4 | CI pipeline, coverage/RTM, Test Summary Report, README, packaging | `05`, `06`, README, zip |

Buffer: half a day for site changes and flaky-test fixes.

---

## 12. Roles and responsibilities

| Role | Person | Responsibilities |
|---|---|---|
| QA Engineer (sole) | Sudeep Ghimiray | Analysis, planning, design, automation, execution, defect reporting, CI, reporting |
| Reviewer / stakeholder | Angelswing panel | Review deliverables, accept or reject |

This is a single-person assessment. Peer review is replaced by self-review checklists and the independent oracle.

---

## 13. Risks and mitigations

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Live third-party site changes its DOM or content | M | H | Page Object as the single locator layer; prefer stable IDs (`#loanamount`, `#emiamount`); smoke test runs first in CI |
| R2 | Ads, popups or consent banners intercept clicks or slow loading | H | M | Block ad domains via `page.route`; close overlays in a fixture; retries = 1 in CI only |
| R3 | Slider precision: a pixel drag snaps to a nearby step | H | M | Drag, then keyboard fine-tune; assert the text box value, not pixel position |
| R4 | Rounding differences between EMI × n, table, chart and Excel | M | M | Defined tolerances (§5.2); compare against unrounded oracle values |
| R5 | Schedule start = current month, so year-wise values change monthly | H | H | Oracle reads the start month from the page; timezone pinned |
| R6 | Downloads behave differently per browser or headless | M | M | Use `waitForEvent('download')`; run Excel suite on all three engines; record a manual fallback |
| R7 | Site rate-limits or blocks automated traffic (incl. CI IPs) | L | H | Keep the suite small and parallelism modest; nightly rather than every minute |
| R8 | Expected behaviour for out-of-range input is undocumented | H | L | Working answers recorded (`01-requirements.md` Q-01…Q-08); report as observations unless clearly wrong |
| R9 | Oracle itself is wrong | L | H | Oracle unit tests against known published values and the brief's screenshot |
| R10 | Single tester: blind spots, limited time | M | M | Risk-based priority (P1 first), exploratory charters, checklists |

---

## 14. Defect management

**Severity (impact)**

| Severity | Definition | Example |
|---|---|---|
| Critical | Wrong core result or app unusable | EMI differs from formula by > ₹1 |
| High | Major function broken, no easy workaround | Excel empty; chart ≠ table |
| Medium | Partly wrong, workaround exists | Yr→Mo does not convert a typed value |
| Low | Cosmetic / minor UX | Misaligned label, inconsistent validation message |

**Priority (urgency):** P1 fix now · P2 next release · P3 when possible.

**Lifecycle:** New → Open → In Progress → Fixed → Retest → Closed (or Reopened / Rejected / Deferred).

**Rules:** reproduce twice and check in a second browser · one defect per report · expected result cites a requirement or the formula · evidence = annotated screenshot or video, plus a Playwright trace for automated failures · logged in `output/EMI_Bug_Reports.docx` with a row in `output/EMI_Issue_Tracker.xlsx`.

---

## 15. Approvals

| Role | Name | Decision | Date | Signature |
|---|---|---|---|---|
| Author | Sudeep Ghimiray | Submitted | 2026-10-03 | |
| Reviewer | Angelswing panel | | | |
