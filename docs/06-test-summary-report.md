# 06 — Test Summary Report: Home Loan EMI Calculator

*IEEE 829 / ISO/IEC/IEEE 29119-3 Test Completion Report, trimmed*

## 1. Document control

| Field | Value |
|---|---|
| Document | Test Summary Report — Home Loan EMI Calculator |
| Application under test | https://emicalculator.net/ (Home Loan tab), live production |
| Test period | 2026-10-03 to 2026-10-04 |
| Author | Sudeep Ghimiray (QA Engineer) |
| Reviewers | Angelswing assessment panel |
| Related documents | `01-requirements.md` · `02-test-plan.md` v1.2 · `03-test-cases.md` / `EMI_Test_Cases.xlsx` · `output/EMI_Bug_Reports.docx` · `output/EMI_Issue_Tracker.xlsx` · `README.md` |
| Version | 1.0 |

---

## 2. Summary

The **core calculation is correct.** Across 8 designed loans, 14 boundary values and 20 random
loans per run, every EMI, total and pie percentage matched the independent formula oracle. The
year-wise chart matched the schedule table year by year, and the downloaded Excel file matched the UI
month by month. This held in Chromium, Firefox and WebKit.

The **weak area is input handling and accessibility.** Four defects were found, all outside the
calculation itself: a malformed rate turns the page into `NaN` (BUG-001, High), typed values are
silently changed into different numbers (BUG-002, BUG-003) and the sliders can't be used with a
screen reader (BUG-004, WCAG Level A).

**Recommendation:** fit for its main purpose (calculating a home-loan EMI from valid input). Fix
BUG-001 before the next release and the input-validation and accessibility defects soon after; the
automated regression suite is ready to confirm the fixes.

| Key figure | Value |
|---|---|
| Test cases designed | 103 (53 × P1) |
| Test cases executed | 96 (93.2 %) — all automated; 7 P3 manual checks not run in this cycle |
| P1 test cases executed | 53 / 53 (100 %) |
| Automated test runs per full suite | 296 across 6 projects |
| Latest local full run | **296 / 296 as expected** — 284 passed, 12 expected failures tracking the 4 bugs, 0 unexpected failures, 0 skipped |
| Latest CI run | 294 passed, 2 failed, 0 skipped — both failures are WebKit timing on the CI runner (TC-CAL-10 timeout, TC-UI-07 recalculation 552–905 ms), test-side, not product defects |
| Defects raised | 4 product defects (1 High, 3 Medium priority) · 0 Critical · all open |
| Requirements covered | 52 / 52 (100 %); all 30 P1 requirements by at least one automated test |

---

## 3. Scope and environment

### 3.1 Tested

Home Loan calculator: three inputs by slider and by typing, Yr/Mo toggle, schedule start month,
calendar/financial-year switch, EMI and totals, pie chart, year-wise chart, year-wise and monthly
schedule, Excel download, PDF download (smoke), Personal/Car loan tabs (smoke), responsive layout,
accessibility basics, visual snapshot and responsiveness timings.

### 3.2 Not tested

As planned (Test Plan §3.2): other calculators, ads and third-party widgets, load/stress/security
testing, PDF content, backend. See §8 for items deferred during the cycle.

### 3.3 Environment

| Item | Local | CI |
|---|---|---|
| Machine | macOS, Apple silicon | GitHub Actions `ubuntu-latest` in `mcr.microsoft.com/playwright:v1.63.0-noble` |
| Framework | Playwright 1.63.0 + TypeScript, Node 20 | same |
| Browsers | Chromium, Firefox, WebKit (Playwright-bundled) · Pixel 7 and iPhone 14 emulation | same |
| Manual checks | Chrome 152 on macOS (bug reproduction, accessibility tree) | — |
| Settings | Locale en-IN, timezone Asia/Kolkata, ad/analytics hosts blocked | same; 1 retry, 2 workers |

---

## 4. Execution results

### 4.1 By test type

Test cases are from `03-test-cases.md`. *Runs* counts every execution across browsers and devices in
one full suite.

| Type | Cases | Automated | Executed | Runs | Passed | Expected fail (known bug) | Unexpected fail | Not run |
|---|---|---|---|---|---|---|---|---|
| Functional | 17 | 16 | 16 | 50 | 50 | 0 | 0 | 1 (manual) |
| Calculation | 13 | 13 | 13 | 39 | 39 | 0 | 0 | 0 |
| Chart ↔ Table | 7 | 7 | 7 | 21 | 21 | 0 | 0 | 0 |
| Schedule table | 10 | 10 | 10 | 36 | 36 | 0 | 0 | 0 |
| Export | 7 | 6 | 6 | 18 | 18 | 0 | 0 | 1 (manual) |
| Boundary | 14 | 14 | 14 | 42 | 42 | 0 | 0 | 0 |
| Negative | 13 | 13 | 13 | 39 | 30 | 9 (BUG-001, 002, 003) | 0 | 0 |
| UI / UX | 9 | 6 | 6 | 20 | 20 | 0 | 0 | 3 (manual) |
| Accessibility | 6 | 4 | 4 | 12 | 9 | 3 (BUG-004) | 0 | 2 (manual) |
| Compatibility | 4 | 4 | 4 | 5 | 5 | 0 | 0 | 0 |
| Regression / CI | 3 | 3 | 3 | 9 | 9 | 0 | 0 | 0 |
| Smoke (environment check) | — | — | — | 5 | 5 | 0 | 0 | — |
| **Total** | **103** | **96** | **96** | **296** | **284** | **12** | **0** | **7** |

Results from the latest full local run (`npx playwright test`, all projects). Regression / CI runs
are the 9 tests of the `unit` project (TC-REG-01 has 7 oracle tests).

### 4.2 By browser and device

| Project | Runs | Passed | Expected fail | Unexpected fail |
|---|---|---|---|---|
| unit (no browser) | 9 | 9 | 0 | 0 |
| Chromium 1280×720 | 93 | 89 | 4 | 0 |
| Firefox 1280×720 | 93 | 89 | 4 | 0 |
| WebKit 1280×720 | 93 | 89 | 4 | 0 |
| Pixel 7 (mobile Chrome) | 4 | 4 | 0 | 0 |
| iPhone 14 (mobile Safari) | 4 | 4 | 0 | 0 |

No browser-specific product defect was found: every defect reproduces identically in all three engines.

### 4.3 CI results

| Run | Passed | Failed | Skipped | Duration | Notes |
|---|---|---|---|---|---|
| CI run 1 | 290 | 3 | 3 | 24.8 min | Failures: TC-UI-08 in Chromium, Firefox, WebKit (load 5.3–6.9 s vs 5 s limit). Skips: TC-UI-06 (no Linux snapshot baseline) |
| **CI run 2 (latest)** | **294** | **2** | **0** | 32.0 min | TC-UI-08 and TC-UI-06 now pass on CI. Failures, WebKit only: TC-CAL-10 (60 s test timeout while typing 8 loans in a row) and TC-UI-07 (recalculation 905 ms, retry 552 ms vs 500 ms limit) |

All CI-only failures so far are **test-side issues, not product defects**:

- **Run 1:** the same page loads in 1.3–1.5 s locally, but CI runners sit far from the site. Fixed:
  TC-UI-08 now uses a 10 s budget on CI (5 s locally) and warns above 5 s. Linux baselines were added,
  so TC-UI-06 now runs on CI.
- **Run 2:** WebKit on the shared CI runner is the slowest engine. TC-CAL-10 types 8 loans (24 fields,
  each waiting for the page to settle) and ran past the 60 s test timeout; TC-UI-07 measured 552–905 ms
  for a recalculation that takes 54–81 ms locally. Both pass in Chromium and Firefox on CI and in all
  browsers locally. Proposed fix: a longer timeout for TC-CAL-10 and a CI budget for TC-UI-07, the same
  approach as TC-UI-08.

A fully green CI run on `main` is pending these two test-side fixes.

### 4.4 Brief tasks

| Brief task | Result |
|---|---|
| a. Set amount, rate and tenure with sliders | **Pass** — all three sliders reach every boundary and step; text box and outputs follow |
| b. EMI correct after recalculation | **Pass** — EMI within ±₹1 and totals within ±₹2 of the formula for D1–D8, boundaries and 20 random loans per run |
| c. Year-wise chart = table | **Pass** — principal, interest and balance equal for every year, also after slider changes, in financial-year mode and in the tooltip |
| d. Excel download and checks | **Pass** — file downloads in Chromium, Firefox and WebKit; inputs, EMI, headers and all monthly rows equal the UI; no empty or error cells |

---

## 5. Defects

### 5.1 Defect list

| Bug ID | Summary | Category | Priority | Severity | Repro rate | Status | Test case |
|---|---|---|---|---|---|---|---|
| BUG-001 | Malformed interest rate `9..5` turns the rate box, EMI, totals and whole schedule into `NaN` | Functional | High | Major | 100 % (7/7) | Reported | TC-NEG-09 |
| BUG-002 | Negative amount `-500000` is silently converted to ₹5,00,000 and calculated without warning | Validation | Medium | Minor | 100 % (8/8) | Reported | TC-NEG-02 |
| BUG-003 | Non-digits dropped and the rest joined: `1e7` → ₹17, `50L` → ₹50, no warning | Validation | Medium | Minor | 100 % (8/8) | Reported | TC-NEG-06 |
| BUG-004 | Slider handles have no role, name or value for screen readers (WCAG 4.1.2, Level A); Yr/Mo radios announced as "loanyears"/"loanmonths" | Accessibility | Medium | Major | 100 % (4/4) | Reported | TC-A11Y-05 |

Full reports with steps, evidence and acceptance criteria: `output/EMI_Bug_Reports.docx` (one page
per bug). Tracker: `output/EMI_Issue_Tracker.xlsx`.

### 5.2 Defect distribution

| | Count |
|---|---|
| By priority | High 1 · Medium 3 · Low 0 |
| By severity | Major 2 · Minor 2 · Critical 0 |
| By category | Functional 1 · Validation 2 · Accessibility 1 |
| By status | Reported (open) 4 · Closed 0 |
| By area | Input handling 3 · Sliders / accessibility 1 · Calculation, chart, schedule, export **0** |

### 5.3 Root cause pattern

BUG-001, 002 and 003 share one cause: the input handler keeps only digits and `.`
(`replace(/[^\d\.]/g, "")`) and never checks the result. It strips a minus sign, letters and
exponents, and lets a second decimal point through. One validation fix in the shared handler
would close all three.

---

## 6. Coverage

| Measure | Value |
|---|---|
| Requirements with ≥ 1 test case | 52 / 52 (100 %) |
| P1 requirements with ≥ 1 automated test | 30 / 30 (100 %) |
| Test cases automated | 96 / 103 (93.2 %) |
| P1 test cases automated | 53 / 53 (100 %) |
| P1 calculation, chart, schedule, export and boundary cases tagged `@regression` | all (enforced by TC-REG-02) |
| Browsers / devices | 3 desktop engines + 2 phone emulations |
| Calculation data | 8 designed loans (D1–D8) + 14 boundary values + 20 seeded random loans per run |

Full RTM: `RTM` sheet in `test-cases/EMI_Test_Cases.xlsx`.

---

## 7. Observations (not defects)

| # | Observation | Assessment |
|---|---|---|
| O-1 | Values typed beyond the slider range (e.g. amount > 2 Cr) are accepted and calculated correctly; the slider pins at its end | By design (Q-01). UX risk: box and slider disagree |
| O-2 | Validation differs between fields: interest `0` reverts to the previous value, tenure `0` becomes 1 | Inconsistent behaviour (Q-03); see recommendation R-2 |
| O-3 | Below 480 px wide, the year-wise chart is hidden; the schedule table is shown instead | By design (site CSS); mobile tests check the table |
| O-4 | Performance: page usable in 1.3–1.5 s and outputs update in 54–81 ms after an input change (local, ads blocked) | Well inside the 5 s / 500 ms targets |
| O-5 | No rounding drift: EMI × months, table sums, chart and Excel all agree within ₹1–2 | Strong point |
| O-6 | Changing inputs and reverting gives identical results (TC-CAL-12); rapid slider movement leaves no stale values (TC-NEG-13) | Strong point |

---

## 8. Deviations from the plan

| Item | Plan | Actual | Reason / impact |
|---|---|---|---|
| 7 manual P3 cases (TC-FUN-17, TC-EXP-07, TC-UI-02, 03, 09, TC-A11Y-04, 06) | Execute manually | Not run in this cycle | Time spent on automation stability; all P3, low risk. Carried to the next cycle |
| Visual snapshot on CI (TC-UI-06) | Run in every CI run | Skipped in CI run 1, runs from run 2 | Linux baselines generated in the Playwright container and committed |
| TC-UI-08 load budget | 5 s everywhere | 5 s locally, 10 s on CI | CI network latency (test defect), see §4.3 |
| TC-UI-07 / TC-CAL-10 on CI WebKit | Pass on every runner | Fail on CI WebKit only (run 2) | Slow shared runner (test defect); CI budget / timeout proposed, see §4.3 |
| Bug log format | `docs/bugs/*.md` + CSV (Test Plan v1.1) | Word file + xlsx tracker in `output/` | Requested format (VEPA, one page per bug); Test Plan v1.2 updated to match |
| Allure reporting | Optional | Not used | Playwright HTML + JUnit are sufficient |

---

## 9. Remaining risks

| Risk | Level | Note |
|---|---|---|
| BUG-001 open: one typo makes the main result `NaN` | High | Core result unusable until the user retypes |
| BUG-002/003 open: user's input silently replaced by a different number | Medium | Plausible but wrong EMI with no warning |
| BUG-004 open: Level A accessibility failure | Medium | Compliance and inclusion risk |
| Live third-party site may change DOM or defaults without notice | Medium | Mitigated by Page Object and daily CI smoke |
| 7 manual P3 checks not executed | Low | Cosmetic / UX areas only |
| Screen-reader behaviour not tested with real assistive technology | Low | Only accessibility tree and axe checks |

---

## 10. Recommendations

### For the product (priority order)

| # | Recommendation | Fixes | Priority |
|---|---|---|---|
| R-1 | Validate every typed value before calculating: reject anything that isn't a single valid number (`Number.isFinite`), revert to the last valid value and show an inline message. Never let `NaN` reach the outputs | BUG-001, 002, 003 | **High — before next release** |
| R-2 | Use one validation rule for all three inputs: same handling of empty, zero, negative and out-of-range values, with the allowed range shown in the message | O-2, BUG-002 | Medium |
| R-3 | Optionally parse common shorthand (`50L`, `1Cr`), since the slider labels use those units | BUG-003 | Low |
| R-4 | Add `role="slider"`, `aria-label`, `aria-valuemin/max/now` and `aria-valuetext` (e.g. "₹50,00,000") to each slider handle and update them on change; give the Yr/Mo radios visible labels | BUG-004 | Medium |
| R-5 | When a typed value is beyond the slider range, say so next to the slider so box and slider don't silently disagree | O-1 | Low |
| R-6 | Add stable `data-testid` attributes to inputs, outputs, chart and table to make automation resilient to layout changes | Maintainability | Low |

### For the test process

| # | Recommendation |
|---|---|
| T-1 | Keep the `@regression` suite in CI on every push and on the weekday schedule; it's the safety net for R-1's input-handler change |
| T-2 | When BUG-001 to 004 are fixed, remove the `test.fail()` markers so the four tests guard against the bugs returning |
| T-3 | ~~Generate Linux snapshot baselines so TC-UI-06 runs on CI~~ Done (CI run 2). Give TC-CAL-10 a longer timeout and TC-UI-07 a CI budget so WebKit timing on shared runners doesn't fail the pipeline |
| T-4 | Run the 7 manual P3 checks and a screen-reader session (VoiceOver / NVDA) in the next cycle |
| T-5 | Track the TC-UI-07 and TC-UI-08 timings from the CI report over time; investigate if they trend above the 500 ms / 5 s requirements |
| T-6 | Add the new edge inputs from the bug reports (`9.5.5`, `5 lakh`, `1Cr`) to the negative test data once the expected behaviour is agreed |

---

## 11. Exit criteria check

| Exit criterion (Test Plan §6) | Status | Evidence |
|---|---|---|
| 100 % of P1 test cases executed | **Met** | 53 / 53 |
| Calculation, chart ↔ table and Excel suites 100 % pass | **Met** | 0 failures in CAL, CHT, SCH, EXP across 3 browsers locally. On CI WebKit, TC-CAL-10 timed out (no value mismatch); every value it checked before the timeout agreed with the oracle |
| ≥ 95 % of all planned cases executed | **Not met** | 93.2 % (96 / 103); the 7 open cases are P3 manual checks (§8) |
| 0 open Critical / High defects without a documented decision | **Met with condition** | BUG-001 (High) open; documented with fix recommendation R-1 and tracked by TC-NEG-09 |
| Every requirement traced; every P1 requirement automated | **Met** | 52 / 52 and 30 / 30 (§6) |
| CI pipeline green on `main` | **Not yet** | CI run 2: 294 passed, 2 failed (WebKit timing, test-side, §4.3); 0 product failures |
| Test Summary Report delivered | **Met** | This document |

**Conclusion:** testing of the calculation, chart, schedule and export is complete and passed.
Release is recommended once BUG-001 is fixed or explicitly accepted; the remaining defects can follow
in the next release.

---

## 12. Lessons learned

- **An independent oracle pays off.** Computing expected values from the formula (and reading the
  start month from the page) made year-wise checks date-proof and avoided golden values recorded from the product itself.
- **Live sites need explicit "settled" waits.** Early false failures came from reading outputs a few
  milliseconds before recalculation; waiting for a quiet DOM removed them.
- **Timing checks depend on where they run.** A 5 s budget that passes at 1.4 s locally fails at
  5–7 s on CI, and a 500 ms recalculation check fails on CI WebKit; budgets and timeouts should be
  per environment.
- **Explore before automating negative cases.** All four defects were found by trying real input
  first, then locked in as automated tests.
- **Mark known bugs, don't hide them.** `test.fail()` with the bug ID keeps the pipeline meaningful
  while still tracking every open defect.

---

## 13. Approval

| Role | Name | Decision | Date | Signature |
|---|---|---|---|---|
| Author | Sudeep Ghimiray | Submitted | 2026-10-04 | |
| Reviewer | Angelswing panel | | | |
