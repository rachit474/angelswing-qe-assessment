# 01 — Requirement Analysis: Home Loan EMI Calculator

| | |
|---|---|
| **Application under test** | https://emicalculator.net/ (Home Loan tab) |
| **Source documents** | `QE Assessment.pdf` (brief), live-site exploration on 2026-10-03 |
| **Author** | Sudeep Ghimiray |
| **Version** | 0.1 (draft) |
| **Feeds** | `02-test-plan.md`, `03-test-cases.md`, RTM sheet in `test-cases/EMI_Test_Cases.xlsx` |

---

## 1. Scope summary

The Home Loan EMI Calculator takes three inputs — **loan amount, annual interest rate, loan tenure** — via sliders or text boxes, and instantly recalculates the **monthly EMI, total interest and total payment**, a **principal-vs-interest pie chart**, a **year-wise bar/line chart** and a **year-wise amortization table** (expandable to months). Results can be **downloaded as Excel/PDF** or **shared as a link**.

**In scope:** Home Loan tab end to end (inputs, calculation, outputs, charts, schedule, Excel export), plus smoke checks of the Personal/Car Loan tabs, responsiveness, accessibility and cross-browser.
**Out of scope:** other calculators on the site, ads and third-party widgets, the comments form, server load/performance testing, PDF content beyond "it downloads".

---

## 2. Explicit asks in the brief

| Brief # | Ask | Covered by |
|---|---|---|
| B-1 | Test Plan document | All REQs → `02-test-plan.md` |
| B-2 | Test cases grouped by testing type | All REQs → `03-test-cases.md` |
| B-3a | Automate: change amount, rate and tenure **using the sliders** | REQ-INP-02, 05, 08 |
| B-3b | Capture EMI and **validate with formula recalculation in test code** | REQ-CALC-01…05 |
| B-3c | **Chart and table values match year-wise** | REQ-CHT-01…04 |
| B-3d | **Download Excel** and add checks | REQ-EXP-01…04 |
| B-4 | Explain regression-suite design for EMI logic | REQ-NFR-06 → README |
| B-5 | CI/CD with GitHub Actions (optional, preferred) | REQ-NFR-07 |
| Sub | Bug reports, Test Summary Report, README, zip + Git repo | Process deliverables (no REQ) |

---

## 3. What the live site actually does (exploration notes)

Captured by reading the DOM, the jQuery-UI slider options and the Highcharts objects.

| Element | Observed |
|---|---|
| Loan amount `#loanamount` + `#loanamountslider` | Default **50,00,000**; slider **0 – 2,00,00,000**, step **1,00,000**; ticks 0, 25L … 200L |
| Interest `#loaninterest` + `#loaninterestslider` | Default **9**; slider **5 – 20**, step **0.25**; ticks 5, 7.5 … 20 |
| Tenure `#loanterm` + `#loantermslider` | Default **20 Yr**; slider **0 – 30**, step **0.5**; Yr/Mo toggle (`#loanyears` / `#loanmonths`) |
| Yr → Mo toggle | 20 → **240**; slider ticks change to 0, 60 … 360; Mo → Yr converts back to 20 |
| EMI Scheme (Advance / Arrears) | Present in the DOM but **hidden on Home Loan tab** (Arrears is checked) |
| Outputs | Loan EMI **₹44,986**, Total Interest **₹57,96,711**, Total Payment **₹1,07,96,711** (all match the brief screenshot) |
| Pie chart (Highcharts #1) | Principal **46.3 %**, Interest **53.7 %**; series holds the **unrounded** interest 57,96,711.47 |
| Year-wise chart (Highcharts #2) | Series **Interest, Principal, Balance**; 21 categories (2026 → 2046); axes "EMI Payment / year" and "Balance" |
| Schedule start `#startmonthyear` | Read-only month picker, default **current month (Oct 2026)** |
| Year format `#yearformat` | "Calendar Year wise" (default) / "Financial Year wise" (labels become FY27, FY28 …) |
| Schedule table | Columns: Year, Principal (A), Interest (B), Total Payment (A + B), Balance, Loan Paid To Date; 21 year rows, each expands to month rows |
| First / last year (Oct 2026 start) | 2026: ₹22,628 + ₹1,12,331 = ₹1,34,959 (3 EMIs), 0.45 %; 2046: ₹4,04,877, balance ₹0, 100.00 % |
| First month (Oct 2026) | Principal ₹7,486, Interest ₹37,500, EMI ₹44,986, Balance ₹49,92,514 |
| Download / share | "Download PDF", "Download Excel", "Share" (all `href="#"` + JS handlers) |
| Other tabs | Personal: 7,50,000 / 11 % / 3 yr (max 30L, 5–25 %, 5 yr). Car: 4,00,000 / 8.5 % / 5 yr (max 20L, 5–20 %, 7 yr) |

### Behaviour of out-of-range / invalid typed input (needs manual confirmation, see Q-01)

| Typed into | Value | Result observed |
|---|---|---|
| Amount | 2,50,00,000 (> max) | **Accepted**; EMI ₹2,24,931 (correct for 2.5 Cr); slider pinned at max |
| Amount | -500000 | Minus sign dropped → **5,00,000** used silently |
| Amount | `abc` | Becomes **0**; EMI ₹0 |
| Interest | 3 (< 5) / 25 (> 20) | **Accepted**; EMI ₹27,730 / ₹1,04,911 |
| Interest | 0 | **Reverts to 9** (previous value) |
| Interest | 8.65 | Accepted; EMI ₹43,867 |
| Tenure (Yr) | 35 (> 30) | **Accepted**; EMI ₹39,200; slider pinned at 30 |
| Tenure (Yr) | 0 | **Becomes 1**; EMI ₹4,37,257 |
| Tenure (Yr) | 20.5 | Accepted; EMI ₹44,596 (matches formula, n = 246) |

> These values came from setting the field and firing change/blur events through a script, not from real keystrokes. Repeat them with real typing before logging any of them as bugs.

---

## 4. Requirements

Priority: **P1** = core calculation / brief-mandated, **P2** = important function / export / UI, **P3** = cosmetic / nice-to-have.
Source: **B** = brief, **S** = observed on the live site, **D** = domain knowledge (finance or web standards).

### 4.1 Inputs (INP)

| REQ-ID | Requirement (one testable behaviour) | Type | Pri | Src |
|---|---|---|---|---|
| REQ-INP-01 | Loan Amount loads with default **₹50,00,000**, Interest **9 %**, Tenure **20 Yr** | Functional | P2 | S, B |
| REQ-INP-02 | Moving the loan-amount slider updates the text box to the slider value (step ₹1,00,000, range 0 – ₹2,00,00,000) | Functional | P1 | B, S |
| REQ-INP-03 | Typing a valid amount and leaving the field moves the slider to the matching position | Functional | P1 | S |
| REQ-INP-04 | Amount shows Indian digit grouping (e.g. `50,00,000`) with a ₹ suffix | UI | P2 | S |
| REQ-INP-05 | Moving the interest slider updates the text box (step 0.25, range 5 – 20 %) | Functional | P1 | B, S |
| REQ-INP-06 | Interest accepts decimal values typed in (e.g. 8.65) and uses them in the calculation | Functional | P1 | S |
| REQ-INP-07 | Typing a valid interest rate moves the slider to match | Functional | P1 | S |
| REQ-INP-08 | Moving the tenure slider updates the text box (step 0.5 yr, range 0 – 30 yr) | Functional | P1 | B, S |
| REQ-INP-09 | Switching Yr → Mo converts the value (20 → 240) and rescales the slider ticks to 0 – 360; Mo → Yr converts back; EMI does not change | Functional | P1 | S |
| REQ-INP-10 | Typing a valid tenure (Yr or Mo) moves the slider to match | Functional | P1 | S |
| REQ-INP-11 | Non-numeric, empty, negative or out-of-range input never results in NaN, Infinity, a blank or a negative EMI; it is clamped, rejected or reverted consistently (expected behaviour: Q-01) | Negative | P1 | D, S |
| REQ-INP-12 | Inputs at the boundaries (min, min+step, max−step, max) are accepted and calculated correctly | Boundary | P1 | D |
| REQ-INP-13 | The schedule start month can be changed via the month picker; the schedule is regenerated from that month | Functional | P2 | S |

### 4.2 Calculation (CALC)

Oracle: `EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)`, with `r = annual % / 12 / 100` and `n = months`.

| REQ-ID | Requirement | Type | Pri | Src |
|---|---|---|---|---|
| REQ-CALC-01 | Displayed Loan EMI = formula EMI rounded to the nearest rupee (±₹1) | Calculation | P1 | B |
| REQ-CALC-02 | Total Payment = unrounded EMI × n, rounded (±₹1–2) | Calculation | P1 | B, S |
| REQ-CALC-03 | Total Interest Payable = Total Payment − Principal (±₹1) | Calculation | P1 | B |
| REQ-CALC-04 | EMI, totals, pie, chart and table all recalculate on every input change, with no page reload or button press | Functional | P1 | B |
| REQ-CALC-05 | Calculation is correct across the data matrix: min/max amount, 5 % / 20 % / decimal rate, 1 yr / 30 yr / month-mode tenure | Calculation | P1 | B, D |
| REQ-CALC-06 | Month-wise amortization: interest_m = balance × r, principal_m = EMI − interest_m, and the final balance is ₹0 | Calculation | P1 | D |
| REQ-CALC-07 | Amount = 0 (or tenure resolving to 0) produces EMI ₹0 or a clear message, not an error | Boundary | P2 | S |

### 4.3 Summary outputs and pie chart (OUT)

| REQ-ID | Requirement | Type | Pri | Src |
|---|---|---|---|---|
| REQ-OUT-01 | Loan EMI, Total Interest Payable and Total Payment are shown with ₹ and Indian grouping | UI | P2 | S |
| REQ-OUT-02 | Pie % for principal = P / Total Payment and for interest = Interest / Total Payment, to 1 decimal place; they add up to 100 % | Calculation | P1 | B, S |
| REQ-OUT-03 | Pie legend shows "Principal Loan Amount" and "Total Interest"; colours match the legend | UI | P3 | S |

### 4.4 Year-wise schedule table (SCH)

| REQ-ID | Requirement | Type | Pri | Src |
|---|---|---|---|---|
| REQ-SCH-01 | The table has columns Year, Principal (A), Interest (B), Total Payment (A + B), Balance, Loan Paid To Date | UI | P2 | S, B |
| REQ-SCH-02 | Each row: Total Payment = Principal + Interest (±₹1) | Calculation | P1 | B |
| REQ-SCH-03 | Balance falls each year to ₹0 in the final year; Loan Paid To Date = (P − Balance) / P, ending at 100.00 % | Calculation | P1 | B, S |
| REQ-SCH-04 | Sum of yearly principal = P; sum of yearly interest = Total Interest Payable (±₹ rows-count) | Calculation | P1 | D |
| REQ-SCH-05 | The first and last years hold only the months the loan is active in that year (partial years), based on the start month | Calculation | P1 | S |
| REQ-SCH-06 | Number of year rows = calendar years spanned by start month + n months | Functional | P2 | S |
| REQ-SCH-07 | Clicking a year expands it to month rows (month, principal, interest, EMI, balance) that add up to the year row | Functional | P2 | S |
| REQ-SCH-08 | "Financial Year wise" regroups the rows Apr–Mar with FY labels (FY27 …); totals are unchanged | Functional | P2 | S |

### 4.5 Year-wise chart (CHT)

| REQ-ID | Requirement | Type | Pri | Src |
|---|---|---|---|---|
| REQ-CHT-01 | The chart has one category per table row, with matching labels (years or FY labels) | Chart↔Table | P1 | B |
| REQ-CHT-02 | For every year, the chart's Principal value equals the table's Principal (±₹1) | Chart↔Table | P1 | B |
| REQ-CHT-03 | For every year, the chart's Interest value equals the table's Interest (±₹1) | Chart↔Table | P1 | B |
| REQ-CHT-04 | For every year, the chart's Balance point equals the table's Balance (±₹1) | Chart↔Table | P1 | B |
| REQ-CHT-05 | The chart redraws after any input change and stays in sync with the table | Functional | P1 | B |
| REQ-CHT-06 | Hovering a bar or point shows a tooltip with the year and ₹ values | UI | P3 | D |

### 4.6 Export and share (EXP)

| REQ-ID | Requirement | Type | Pri | Src |
|---|---|---|---|---|
| REQ-EXP-01 | "Download Excel" downloads a non-empty .xlsx/.xls file with a sensible filename | Export | P1 | B |
| REQ-EXP-02 | The Excel file contains the input values (amount, rate, tenure) and EMI matching the UI | Export | P1 | B |
| REQ-EXP-03 | The Excel schedule rows (year and/or month) match the UI table values (±₹1) and have correct headers | Export | P1 | B |
| REQ-EXP-04 | The Excel file opens without errors and contains no `#VALUE!`, `NaN` or empty required cells | Export | P2 | B, D |
| REQ-EXP-05 | "Download PDF" downloads a non-empty PDF | Export | P3 | S |
| REQ-EXP-06 | "Share" produces a link that reopens the calculator with the same inputs pre-filled | Export | P3 | S |

### 4.7 Loan-type tabs (TAB)

| REQ-ID | Requirement | Type | Pri | Src |
|---|---|---|---|---|
| REQ-TAB-01 | Home / Personal / Car tabs each load their own defaults and slider ranges (see §3) and relabel the amount field | Functional | P3 | S |
| REQ-TAB-02 | Switching away and back to Home Loan restores the Home Loan values (or resets them to defaults — behaviour to confirm, Q-05) | Functional | P3 | S |

### 4.8 Non-functional (NFR)

| REQ-ID | Requirement | Type | Pri | Src |
|---|---|---|---|---|
| REQ-NFR-01 | Works in Chromium, Firefox and WebKit (latest stable) | Compatibility | P2 | D |
| REQ-NFR-02 | Layout is usable at 375 px (mobile), 768 px (tablet) and 1280 px+ (desktop), with no horizontal scroll and readable outputs | Responsive | P2 | D |
| REQ-NFR-03 | WCAG 2.1 AA basics: axe reports 0 critical issues; inputs have labels; sliders work with the keyboard; focus is visible | Accessibility | P2 | D |
| REQ-NFR-04 | Outputs refresh within ~500 ms of an input change (perceived instant) | Performance | P3 | D |
| REQ-NFR-05 | The page loads and the calculator is usable within ~5 s on a normal connection, ads included | Performance | P3 | D |
| REQ-NFR-06 | A tagged regression suite covers all P1 CALC / CHT / SCH / EXP requirements with a data-driven oracle | Regression | P1 | B |
| REQ-NFR-07 | The suite runs in GitHub Actions on push/PR and on a nightly schedule, and publishes an HTML report | CI | P2 | B |

**Total: 56 requirements** (INP 13 · CALC 7 · OUT 3 · SCH 8 · CHT 6 · EXP 6 · TAB 2 · NFR 7) — **33 × P1**.

---

## 5. Assumptions

| ID | Assumption |
|---|---|
| A-01 | The site implements the standard reducing-balance EMI formula (stated on the page itself); the test oracle uses the same formula. |
| A-02 | Totals are computed from the **unrounded** EMI (verified: 240 × 44,986.298 = 1,07,96,711). Compare with ±₹1 for EMI and ±₹2 for totals. |
| A-03 | The schedule starts at the **current month** unless changed, so year-wise expected values depend on the run date. Tests either pin the start month or compute expectations from the start month the page shows. The brief's table (2026 = ₹85,508 principal) was taken with an earlier start month, so it is **not** a fixed oracle. |
| A-04 | ₹ symbols, spaces and Indian commas are stripped before numeric comparison. |
| A-05 | The EMI Scheme (Advance/Arrears) is hidden on the Home Loan tab, so Home Loan is always **EMI in Arrears**. |
| A-06 | Highcharts series data is a valid source for the "chart value" (more reliable than reading tooltips); a tooltip spot-check covers what the user sees. |
| A-07 | Ads and third-party scripts are not under test; automation may block them to keep tests stable. |
| A-08 | The public production site is the only environment; there is no test build, no API and no access to the source code (black-box). |
| A-09 | The Excel content is checked against the UI at the moment of download; the exact sheet layout is learned from the first download. |

---

## 6. Open questions

With no product owner to ask, each question has a proposed working answer. That answer becomes the expected result unless evidence says otherwise.

| ID | Question | Proposed working answer |
|---|---|---|
| Q-01 | What should happen when typed values fall outside the slider range (amount > 2 Cr, rate < 5 or > 20, tenure > 30)? Today they are **accepted and calculated** while the slider pins at its end. | Accepting them is **by design** (precise entry), as long as the EMI is correct. Log as an observation and UX risk (slider and box disagree), not a defect. |
| Q-02 | Typing `-500000` silently becomes 5,00,000; `abc` becomes 0. Is that acceptable? | No. Silently changing the sign is a **potential defect** (Low/Medium): the user sees a value they didn't enter, with no warning. Confirm with real typing first. |
| Q-03 | Interest 0 reverts to the previous value, while tenure 0 becomes 1. Should validation behave the same way across fields? | Inconsistent validation → UX observation. Expected: same rule for every field. |
| Q-04 | Should the slider position round typed values to its step (e.g. 8.65 % vs. step 0.25)? | No. Typed precision is used in the calculation; the slider shows the nearest position. |
| Q-05 | Do Home Loan values survive switching to Personal/Car and back? | Learn by observation; treat as P3. |
| Q-06 | What sheet and column layout does the Excel file use (yearly, monthly or both)? | Learn from the first download, then lock it as the expected structure. |
| Q-07 | Is the PDF in scope for content checks? | No — downloads-only check (P3). |
| Q-08 | Which browsers/devices matter most to the business? | Chromium desktop as primary; Firefox, WebKit and one mobile viewport as secondary. |

---

## 7. Seed test data (formula oracle, verified against the live site)

| # | P (₹) | Rate | Tenure | Expected EMI | Total payment | Total interest | Principal % | Why |
|---|---|---|---|---|---|---|---|---|
| D1 | 50,00,000 | 9 % | 20 yr | **44,986** | 1,07,96,711 | 57,96,711 | 46.3 | Default / brief screenshot ✔ site |
| D2 | 1,00,000 | 5 % | 1 yr | 8,561 | 1,02,729 | 2,729 | 97.3 | Low rate, short term |
| D3 | 2,00,00,000 | 20 % | 30 yr | 3,34,204 | 12,03,13,345 | 10,03,13,345 | 16.6 | All inputs at max |
| D4 | 25,00,000 | 8.65 % | 15 yr | 24,839 | 44,70,984 | 19,70,984 | 55.9 | Decimal rate |
| D5 | 10,00,000 | 12 % | 6 mo | 1,72,548 | 10,35,290 | 35,290 | 96.6 | Month mode |
| D6 | 75,00,000 | 7.5 % | 25 yr | 55,424 | 1,66,27,302 | 91,27,302 | 45.1 | Tick values |
| D7 | 50,00,000 | 9 % | 20.5 yr | 44,596 | 1,09,70,610 | 59,70,610 | 45.6 | Half-year step ✔ site |
| D8 | 2,50,00,000 | 9 % | 20 yr | 2,24,931 | 5,39,83,557 | 2,89,83,557 | 46.3 | Typed above slider max ✔ site |

---

## 8. RTM seed

Test IDs are filled in by `test-design`; status by `test-execution`.

| REQ-ID | Short description | Pri | Brief | Test IDs | Automated? |
|---|---|---|---|---|---|
| REQ-INP-01 | Defaults 50L / 9 % / 20 yr | P2 | – | | |
| REQ-INP-02 | Amount slider → text box | P1 | B-3a | | |
| REQ-INP-03 | Amount text box → slider | P1 | – | | |
| REQ-INP-04 | Amount INR formatting | P2 | – | | |
| REQ-INP-05 | Interest slider → text box | P1 | B-3a | | |
| REQ-INP-06 | Decimal interest accepted | P1 | – | | |
| REQ-INP-07 | Interest text box → slider | P1 | – | | |
| REQ-INP-08 | Tenure slider → text box | P1 | B-3a | | |
| REQ-INP-09 | Yr ↔ Mo conversion | P1 | – | | |
| REQ-INP-10 | Tenure text box → slider | P1 | – | | |
| REQ-INP-11 | Invalid input handled, no NaN | P1 | – | | |
| REQ-INP-12 | Boundary values | P1 | – | | |
| REQ-INP-13 | Start month picker | P2 | – | | |
| REQ-CALC-01 | EMI = formula ±₹1 | P1 | B-3b | | |
| REQ-CALC-02 | Total payment = EMI × n | P1 | B-3b | | |
| REQ-CALC-03 | Total interest = total − P | P1 | B-3b | | |
| REQ-CALC-04 | Live recalculation | P1 | B-3b | | |
| REQ-CALC-05 | Data-matrix correctness | P1 | B-3b, B-4 | | |
| REQ-CALC-06 | Monthly amortization, final balance 0 | P1 | B-4 | | |
| REQ-CALC-07 | Zero amount / tenure | P2 | – | | |
| REQ-OUT-01 | Output formatting | P2 | – | | |
| REQ-OUT-02 | Pie % correct | P1 | B-3b | | |
| REQ-OUT-03 | Pie legend / colours | P3 | – | | |
| REQ-SCH-01 | Table columns | P2 | B-3c | | |
| REQ-SCH-02 | Row total = A + B | P1 | B-3c | | |
| REQ-SCH-03 | Balance → 0, paid % → 100 | P1 | B-3c | | |
| REQ-SCH-04 | Column sums = P / interest | P1 | B-3c | | |
| REQ-SCH-05 | Partial first / last year | P1 | B-3c | | |
| REQ-SCH-06 | Row count | P2 | B-3c | | |
| REQ-SCH-07 | Month expansion adds up | P2 | – | | |
| REQ-SCH-08 | Financial-year grouping | P2 | – | | |
| REQ-CHT-01 | Chart categories = table rows | P1 | B-3c | | |
| REQ-CHT-02 | Chart principal = table | P1 | B-3c | | |
| REQ-CHT-03 | Chart interest = table | P1 | B-3c | | |
| REQ-CHT-04 | Chart balance = table | P1 | B-3c | | |
| REQ-CHT-05 | Chart redraws in sync | P1 | B-3c | | |
| REQ-CHT-06 | Tooltip | P3 | – | | |
| REQ-EXP-01 | Excel downloads | P1 | B-3d | | |
| REQ-EXP-02 | Excel inputs / EMI = UI | P1 | B-3d | | |
| REQ-EXP-03 | Excel schedule = UI | P1 | B-3d | | |
| REQ-EXP-04 | Excel opens, no errors | P2 | B-3d | | |
| REQ-EXP-05 | PDF downloads | P3 | – | | |
| REQ-EXP-06 | Share link restores inputs | P3 | – | | |
| REQ-TAB-01 | Tab defaults / ranges | P3 | – | | |
| REQ-TAB-02 | Tab switch retains values | P3 | – | | |
| REQ-NFR-01 | Cross-browser | P2 | – | | |
| REQ-NFR-02 | Responsive | P2 | – | | |
| REQ-NFR-03 | Accessibility AA basics | P2 | – | | |
| REQ-NFR-04 | Recalc ≤ 500 ms | P3 | – | | |
| REQ-NFR-05 | Page load ≤ 5 s | P3 | – | | |
| REQ-NFR-06 | Regression suite | P1 | B-4 | | |
| REQ-NFR-07 | GitHub Actions CI | P2 | B-5 | | |

---

## 9. Risks surfaced during analysis (input to Test Plan §13)

| Risk | Impact | Mitigation |
|---|---|---|
| Year-wise values change with the run date (start month = current month) | Hard-coded expectations break every month | Compute expectations from the start month the page shows, or pin the start month in the test |
| Heavy ads and third-party scripts | Flaky loads, blocked clicks | Block ad domains in Playwright; wait for the Highcharts render |
| jQuery-UI sliders have no native `<input type=range>` | Hard to drag precisely | Drag by computed pixel offset, or use keyboard arrows on the handle; then assert on the text box |
| Rounding differences between UI, chart and Excel | False failures | Tolerances defined in A-02; compare unrounded values where available |
| Download / share handlers are JS-only (`href="#"`) | Download events may not fire headless | Use Playwright `waitForEvent('download')`; check in all browsers |
