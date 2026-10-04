# 03 — Test Cases: Home Loan EMI Calculator

| | |
|---|---|
| Source | `docs/01-requirements.md`, `docs/02-test-plan.md` |
| Workbook | `test-cases/EMI_Test_Cases.xlsx` (with execution columns, data matrix, partitions, decision table, RTM) |
| Version | 1.0 · 2026-10-03 · Sudeep Ghimiray |

Expected values come from the formula oracle `EMI = P·r·(1+r)^n / ((1+r)^n − 1)`, with `r = annual% / 12 / 100`. Tolerances: EMI ±₹1, totals ±₹2, table/chart/Excel cells ±₹1. Default preconditions: site open, Home Loan tab, defaults loaded, ads blocked. 

## Summary

| Type | Cases | P1 | P2 | P3 | Automated |
|---|---|---|---|---|---|
| Functional | 17 | 12 | 2 | 3 | 16 |
| Calculation | 13 | 11 | 2 | 0 | 13 |
| Chart ↔ Table | 7 | 5 | 1 | 1 | 7 |
| Schedule Table | 10 | 5 | 5 | 0 | 10 |
| Export | 7 | 4 | 1 | 2 | 6 |
| Boundary | 14 | 10 | 4 | 0 | 14 |
| Negative | 13 | 4 | 7 | 2 | 13 |
| UI / UX | 9 | 0 | 3 | 6 | 6 |
| Accessibility | 6 | 0 | 4 | 2 | 4 |
| Compatibility | 4 | 0 | 4 | 0 | 4 |
| Regression / CI | 3 | 2 | 1 | 0 | 3 |
| **Total** | **103** | **53** | **34** | **16** | **96 (93 %)** |

## Calculation data matrix

| Set | Principal | Rate | Tenure | EMI | Total payment | Total interest | Principal % | Why |
|---|---|---|---|---|---|---|---|---|
| D1 | ₹50,00,000 | 9 % | 20 Yr | ₹44,986 | ₹1,07,96,711 | ₹57,96,711 | 46.3 | Default / brief screenshot |
| D2 | ₹1,00,000 | 5 % | 1 Yr | ₹8,561 | ₹1,02,729 | ₹2,729 | 97.3 | Low amount, min rate, short term |
| D3 | ₹2,00,00,000 | 20 % | 30 Yr | ₹3,34,204 | ₹12,03,13,345 | ₹10,03,13,345 | 16.6 | All inputs at max |
| D4 | ₹25,00,000 | 8.65 % | 15 Yr | ₹24,839 | ₹44,70,984 | ₹19,70,984 | 55.9 | Decimal rate (typed) |
| D5 | ₹10,00,000 | 12 % | 6 Mo | ₹1,72,548 | ₹10,35,290 | ₹35,290 | 96.6 | Month mode |
| D6 | ₹75,00,000 | 7.5 % | 25 Yr | ₹55,424 | ₹1,66,27,302 | ₹91,27,302 | 45.1 | Slider tick values |
| D7 | ₹50,00,000 | 9 % | 20.5 Yr | ₹44,596 | ₹1,09,70,610 | ₹59,70,610 | 45.6 | Half-year step |
| D8 | ₹2,50,00,000 | 9 % | 20 Yr | ₹2,24,931 | ₹5,39,83,557 | ₹2,89,83,557 | 46.3 | Typed above slider max |

## Functional

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-FUN-01 | INP-01, CALC-01 | Default values and outputs on page load | Open https://emicalculator.net/ → Read the 3 inputs and 3 outputs | — | Amount 50,00,000 · Interest 9 · Tenure 20 (Yr selected) · EMI ₹44,986 · Total Interest ₹57,96,711 · Total Payment ₹1,07,96,711 (matches brief screenshot) | P1 | Y |
| TC-FUN-02 | INP-02, CALC-04 | Loan amount slider drag updates text box and outputs | Drag amount slider handle to the 75L tick → Read amount box and EMI | Target 75,00,000 | Amount box = 75,00,000 · EMI ₹67,479 · Total Interest ₹86,95,067 · Total Payment ₹1,61,95,067 | P1 | Y |
| TC-FUN-03 | INP-02 | Amount slider moves in ₹1,00,000 steps with keyboard | Focus amount slider handle → Press → once → Press ← twice | Start 50,00,000 | After → : 51,00,000 · after ←← : 49,00,000 · EMI recalculates each time | P2 | Y |
| TC-FUN-04 | INP-03 | Typing a loan amount moves the slider | Clear amount box → Type 10000000 → Press Tab | 1,00,00,000 | Box shows 1,00,00,000 · slider handle at 50 % of track · EMI ₹89,973 · Total Interest ₹1,15,93,423 · Total Payment ₹2,15,93,423 | P1 | Y |
| TC-FUN-05 | INP-05 | Interest slider drag updates text box and outputs | Drag interest slider handle to the 12.5 tick → Read interest box and EMI | 12.5 % | Interest box = 12.5 · EMI ₹56,807 · Total Interest ₹86,33,687 · Total Payment ₹1,36,33,687 | P1 | Y |
| TC-FUN-06 | INP-06 | Decimal interest typed is used unrounded in calculation | Clear interest box → Type 8.65 → Press Tab | 8.65 % | Box keeps 8.65 · EMI ₹43,867 · Total Interest ₹55,28,083 · Total Payment ₹1,05,28,083 (not the 8.75 slider step) | P1 | Y |
| TC-FUN-07 | INP-07 | Typing an interest rate moves the slider | Clear interest box → Type 15 → Press Tab | 15 % | Slider handle at 66.7 % of track (5–20 range) · EMI ₹65,839 · Total Interest ₹1,08,01,475 · Total Payment ₹1,58,01,475 | P1 | Y |
| TC-FUN-08 | INP-08 | Tenure slider drag updates text box and outputs | Drag tenure slider handle to the 25 tick → Read tenure box and EMI | 25 Yr | Tenure box = 25 · EMI ₹41,960 · Total Interest ₹75,87,945 · Total Payment ₹1,25,87,945 | P1 | Y |
| TC-FUN-09 | INP-10 | Typing a tenure moves the slider | Clear tenure box → Type 10 → Press Tab | 10 Yr | Slider handle at 33.3 % of track · EMI ₹63,338 · Total Interest ₹26,00,546 · Total Payment ₹76,00,546 | P1 | Y |
| TC-FUN-10 | INP-09 | Yr → Mo toggle converts tenure and rescales slider | Click 'Mo' → Read tenure box, slider ticks, EMI | 20 Yr | Tenure box = 240 · ticks 0, 60, 120 … 360 · EMI unchanged (₹44,986) | P1 | Y |
| TC-FUN-11 | INP-09 | Mo → Yr toggle converts back without drift | Click 'Mo' → Click 'Yr' → Repeat 3 times | 20 Yr | Tenure box returns to 20 every time (never 2880 or 1.67) · EMI ₹44,986 | P1 | Y |
| TC-FUN-12 | INP-10, CALC-05 | Tenure typed in months is calculated in months | Set amount 10,00,000 and interest 12 → Click 'Mo' → Type 6 in tenure, Tab | 10,00,000 · 12 % · 6 Mo | EMI ₹1,72,548 · Total Interest ₹35,290 · Total Payment ₹10,35,290 | P1 | Y |
| TC-FUN-13 | CALC-04 | All outputs refresh on change with no reload or button | Note EMI, pie %, chart first bar, table first row → Move each slider once → Watch URL / navigation events | Any change | EMI, totals, pie, chart and table all update within ~0.5 s · no page navigation · no Calculate button required | P1 | Y |
| TC-FUN-14 | INP-13, SCH-05 | Changing schedule start month regenerates schedule | Open start-month picker → Choose Jan 2027 → Read first/last table rows | Start Jan 2027 | First row 2027 = 12 EMIs (Total ≈ ₹5,39,836) · last row 2046 · 20 year rows · balance ₹0 in 2046 | P2 | Y |
| TC-FUN-15 | TAB-01 | Personal Loan tab loads its own defaults | Click 'Personal Loan' tab → Read label, inputs, slider max | — | Label 'Personal Loan Amount' · 7,50,000 / 11 % / 3 Yr · EMI ₹24,554 · Total Interest ₹1,33,945 · Total Payment ₹8,83,945 | P3 | Y |
| TC-FUN-16 | TAB-01 | Car Loan tab loads its own defaults | Click 'Car Loan' tab → Read label, inputs | — | Label 'Car Loan Amount' · 4,00,000 / 8.5 % / 5 Yr · EMI ₹8,207 · Total Interest ₹92,397 · Total Payment ₹4,92,397 | P3 | Y |
| TC-FUN-17 | TAB-02 | Returning to Home Loan tab shows Home Loan values | Set Home Loan amount 75,00,000 → Switch to Personal Loan → Switch back to Home Loan | 75,00,000 | Home Loan shows either 75,00,000 (retained) or 50,00,000 (reset) — never Personal Loan values; behaviour recorded (Q-05) | P3 | N |

## Calculation

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-CAL-01 | CALC-01, CALC-02, CALC-03, CALC-05 | [D1] EMI and totals match formula — Default / brief screenshot | Set amount, interest, tenure (sliders where reachable, else type) → Read EMI, Total Interest, Total Payment → Recompute with oracle | ₹50,00,000 · 9 % · 20 Yr | EMI ₹44,986 (±₹1) · Total Payment ₹1,07,96,711 (±₹2) · Total Interest ₹57,96,711 (±₹2) | P1 | Y |
| TC-CAL-02 | CALC-01, CALC-02, CALC-03, CALC-05 | [D2] EMI and totals match formula — Low amount, min rate, short term | Set amount, interest, tenure (sliders where reachable, else type) → Read EMI, Total Interest, Total Payment → Recompute with oracle | ₹1,00,000 · 5 % · 1 Yr | EMI ₹8,561 (±₹1) · Total Payment ₹1,02,729 (±₹2) · Total Interest ₹2,729 (±₹2) | P1 | Y |
| TC-CAL-03 | CALC-01, CALC-02, CALC-03, CALC-05 | [D3] EMI and totals match formula — All inputs at max | Set amount, interest, tenure (sliders where reachable, else type) → Read EMI, Total Interest, Total Payment → Recompute with oracle | ₹2,00,00,000 · 20 % · 30 Yr | EMI ₹3,34,204 (±₹1) · Total Payment ₹12,03,13,345 (±₹2) · Total Interest ₹10,03,13,345 (±₹2) | P1 | Y |
| TC-CAL-04 | CALC-01, CALC-02, CALC-03, CALC-05 | [D4] EMI and totals match formula — Decimal rate (typed) | Set amount, interest, tenure (sliders where reachable, else type) → Read EMI, Total Interest, Total Payment → Recompute with oracle | ₹25,00,000 · 8.65 % · 15 Yr | EMI ₹24,839 (±₹1) · Total Payment ₹44,70,984 (±₹2) · Total Interest ₹19,70,984 (±₹2) | P1 | Y |
| TC-CAL-05 | CALC-01, CALC-02, CALC-03, CALC-05 | [D5] EMI and totals match formula — Month mode | Set amount, interest, tenure (sliders where reachable, else type) → Read EMI, Total Interest, Total Payment → Recompute with oracle | ₹10,00,000 · 12 % · 6 Mo | EMI ₹1,72,548 (±₹1) · Total Payment ₹10,35,290 (±₹2) · Total Interest ₹35,290 (±₹2) | P1 | Y |
| TC-CAL-06 | CALC-01, CALC-02, CALC-03, CALC-05 | [D6] EMI and totals match formula — Slider tick values | Set amount, interest, tenure (sliders where reachable, else type) → Read EMI, Total Interest, Total Payment → Recompute with oracle | ₹75,00,000 · 7.5 % · 25 Yr | EMI ₹55,424 (±₹1) · Total Payment ₹1,66,27,302 (±₹2) · Total Interest ₹91,27,302 (±₹2) | P1 | Y |
| TC-CAL-07 | CALC-01, CALC-02, CALC-03, CALC-05 | [D7] EMI and totals match formula — Half-year step | Set amount, interest, tenure (sliders where reachable, else type) → Read EMI, Total Interest, Total Payment → Recompute with oracle | ₹50,00,000 · 9 % · 20.5 Yr | EMI ₹44,596 (±₹1) · Total Payment ₹1,09,70,610 (±₹2) · Total Interest ₹59,70,610 (±₹2) | P1 | Y |
| TC-CAL-08 | CALC-01, CALC-02, CALC-03, CALC-05 | [D8] EMI and totals match formula — Typed above slider max | Set amount, interest, tenure (sliders where reachable, else type) → Read EMI, Total Interest, Total Payment → Recompute with oracle | ₹2,50,00,000 · 9 % · 20 Yr | EMI ₹2,24,931 (±₹1) · Total Payment ₹5,39,83,557 (±₹2) · Total Interest ₹2,89,83,557 (±₹2) | P1 | Y |
| TC-CAL-09 | OUT-02 | Pie chart % = principal / total and interest / total | Defaults → Read pie data labels and Highcharts series | D1 | Principal 46.3 % · Interest 53.7 % (1 dp) · series values 50,00,000 and 57,96,711 | P1 | Y |
| TC-CAL-10 | OUT-02 | Pie percentages add up to 100 % across data matrix | For each D1–D8: set inputs → Read both pie % | D1–D8 | Principal % + Interest % = 100.0 (±0.1) for every row; each equals oracle % | P1 | Y |
| TC-CAL-11 | CALC-06 | Monthly amortization of first and last month | Defaults → Expand first year row → Read first month; expand last year, read last month | D1 | First month: Interest ₹37,500 · Principal ₹7,486 · Balance ₹49,92,514 · last month Balance ₹0 | P1 | Y |
| TC-CAL-12 | CALC-04 | Change and revert inputs returns identical results (no drift) | Read defaults → Move all three sliders to other values → Type 50,00,000 / 9 / 20 back | D1 → D6 → D1 | Outputs identical to initial: EMI ₹44,986 · Total Interest ₹57,96,711 · Total Payment ₹1,07,96,711 | P2 | Y |
| TC-CAL-13 | CALC-05 | Seeded random inputs agree with oracle (nightly) | Generate 20 random (P, r, n) within slider ranges from logged seed → Type each → Compare outputs with oracle | Seeded random | All 20 combos: EMI ±₹1, totals ±₹2; seed printed in report for reproduction | P2 | Y |

## Chart ↔ Table

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-CHT-01 | CHT-01, SCH-06 | Chart categories equal table year rows | Defaults → Read Highcharts xAxis categories → Read table Year column | D1, current start month | Same count (21 for an Oct start) and identical labels in the same order | P1 | Y |
| TC-CHT-02 | CHT-02 | Chart Principal equals table Principal for every year | Read 'Principal' series values → Read table Principal (A) per year → Compare year by year | D1 | Every year: |chart − table| ≤ ₹1 | P1 | Y |
| TC-CHT-03 | CHT-03 | Chart Interest equals table Interest for every year | Read 'Interest' series values → Read table Interest (B) per year → Compare | D1 | Every year: |chart − table| ≤ ₹1 | P1 | Y |
| TC-CHT-04 | CHT-04 | Chart Balance equals table Balance for every year | Read 'Balance' series values → Read table Balance per year → Compare | D1 | Every year: |chart − table| ≤ ₹1 · last point ₹0 | P1 | Y |
| TC-CHT-05 | CHT-05, INP-02, INP-05, INP-08 | Chart and table stay in sync after slider changes | Using sliders set 75L / 7.5 % / 25 Yr → Repeat TC-CHT-01…04 comparisons → Repeat for 200L / 20 % / 30 Yr | D6, D3 | All categories, Principal, Interest, Balance match table (±₹1) for both data sets; values equal oracle schedule | P1 | Y |
| TC-CHT-06 | CHT-01, SCH-08 | Financial-year mode: chart labels equal table labels | Select 'Financial Year wise' → Compare chart categories and table Year column | D1 | Both show FY labels (FY27 …) in the same order and count; values match ±₹1 | P2 | Y |
| TC-CHT-07 | CHT-06 | Hover tooltip shows year and ₹ values matching table | Hover the 3rd bar → Read tooltip | D1 | Tooltip shows the year and Principal / Interest / Balance in ₹ that equal that table row | P3 | Y |

## Schedule Table

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-SCH-01 | SCH-01 | Schedule table has the required columns | Scroll to schedule → Read header row | — | Year · Principal (A) · Interest (B) · Total Payment (A + B) · Balance · Loan Paid To Date | P2 | Y |
| TC-SCH-02 | SCH-02 | Each row: Total Payment = Principal + Interest | For every year row, parse A, B, A+B | D1 | |(A + B) − Total| ≤ ₹1 on every row | P1 | Y |
| TC-SCH-03 | SCH-03 | Balance decreases to ₹0 and Loan Paid reaches 100 % | Read Balance and Loan Paid To Date for all rows | D1 | Balance strictly decreasing, last = ₹0 · Paid % = (P − Balance) / P ±0.01 · last = 100.00 % | P1 | Y |
| TC-SCH-04 | SCH-04 | Column sums equal principal and total interest | Sum Principal column → Sum Interest column → Compare with inputs and summary | D1 | ΣPrincipal = 50,00,000 (±₹ number of rows) · ΣInterest = Total Interest 57,96,711 (±₹ rows) | P1 | Y |
| TC-SCH-05 | SCH-05 | First and last calendar years are partial per start month | Read start month (e.g. Oct 2026) → Read first and last row totals | D1, start Oct 2026 | 2026 Total = 3 × EMI ≈ ₹1,34,959 · 2046 Total = 9 × EMI ≈ ₹4,04,877 · middle years ₹5,39,836 | P1 | Y |
| TC-SCH-06 | SCH-06 | Number of year rows matches years spanned | Start Oct 2026 → count rows → Start Jan 2027 → count rows | D1 | Oct 2026 start: 21 rows (2026–2046) · Jan 2027 start: 20 rows (2027–2046) | P2 | Y |
| TC-SCH-07 | SCH-07 | Expanding a year shows months that add up to the year | Click first year row (+) → Read month rows → Sum month columns | D1 | Month rows appear (Oct, Nov, Dec for 2026) · EMI column = 44,986 each · sums equal the year row ±₹1 | P2 | Y |
| TC-SCH-08 | SCH-02, SCH-03, SCH-05, CALC-06 | Every year row equals the oracle amortization schedule | Read start month from page → Build oracle schedule grouped by calendar year → Compare all cells | D1, D4, D6 | Principal, Interest, Total, Balance per year ±₹1 · Paid % ±0.01 for all rows of all 3 data sets | P1 | Y |
| TC-SCH-09 | SCH-08 | Financial-year grouping keeps totals | Select 'Financial Year wise' → Sum columns → Check first row covers Oct–Mar | D1 | Labels FY27 … · first row = 6 EMIs for Oct 2026 start · ΣPrincipal and ΣInterest unchanged from calendar view | P2 | Y |
| TC-SCH-10 | SCH-03, SCH-06 | Short month-mode loan schedule closes to zero | 10,00,000 / 12 % / 6 Mo → Read schedule rows | D5 | 1–2 year rows (depending on start month) · ΣPrincipal = 10,00,000 · final balance ₹0 · paid 100.00 % | P2 | Y |

## Export

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-EXP-01 | EXP-01 | Download Excel produces a non-empty spreadsheet | Click 'Download Excel' → Capture download event → Check filename and size | D1 | One download · .xlsx or .xls extension · size > 0 · file opens with SheetJS | P1 | Y |
| TC-EXP-02 | EXP-02 | Excel inputs and EMI equal the UI | Download Excel → Parse amount, rate, tenure, EMI, totals cells | D1 | Amount 50,00,000 · 9 % · 20 Yr · EMI ₹44,986 · Total Interest ₹57,96,711 · Total Payment ₹1,07,96,711 (±₹1) | P1 | Y |
| TC-EXP-03 | EXP-03 | Excel schedule rows equal UI table | Download Excel → Parse schedule rows → Compare with UI table per year (and month if present) | D1 | Same row count and years · Principal, Interest, Total, Balance per row ±₹1 | P1 | Y |
| TC-EXP-04 | EXP-04 | Excel has correct headers and no error or empty cells | Download Excel → Scan every used cell | D1 | Headers present and readable · no Excel error values (VALUE / REF errors), NaN or Infinity · no blank cells in required columns | P2 | Y |
| TC-EXP-05 | EXP-02, EXP-03 | Excel reflects inputs changed via sliders | Using sliders set 75L / 7.5 % / 25 Yr → Download Excel → Compare inputs, EMI, schedule | D6 | EMI ₹55,424 · Total Interest ₹91,27,302 · Total Payment ₹1,66,27,302 · schedule rows = UI table ±₹1 | P1 | Y |
| TC-EXP-06 | EXP-05 | Download PDF produces a non-empty PDF | Click 'Download PDF' → Capture download | D1 | One .pdf download · size > 0 · starts with %PDF | P3 | Y |
| TC-EXP-07 | EXP-06 | Share link reopens calculator with same inputs | Set 25,00,000 / 8.65 / 15 → Click 'Share', copy link → Open link in new context | D4 | New page shows 25,00,000 / 8.65 / 15 and EMI ₹24,839 · Total Interest ₹19,70,984 · Total Payment ₹44,70,984 | P3 | N |

## Boundary

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-BVA-01 | INP-12, CALC-07 | Amount at minimum (0) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | ₹0 · 9 % · 20 Yr | EMI ₹0 · totals ₹0 · no NaN / Infinity / blank | P2 | Y |
| TC-BVA-02 | INP-12 | Amount at min + step (1,00,000) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | ₹1,00,000 · 9 % · 20 Yr | EMI ₹900 · Total Interest ₹1,15,934 · Total Payment ₹2,15,934 | P1 | Y |
| TC-BVA-03 | INP-12 | Amount at max − step (1,99,00,000) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | ₹1,99,00,000 · 9 % · 20 Yr | EMI ₹1,79,045 · Total Interest ₹2,30,70,912 · Total Payment ₹4,29,70,912 | P1 | Y |
| TC-BVA-04 | INP-12 | Amount at maximum (2,00,00,000) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | ₹2,00,00,000 · 9 % · 20 Yr | EMI ₹1,79,945 · Total Interest ₹2,31,86,846 · Total Payment ₹4,31,86,846 · slider handle at right end | P1 | Y |
| TC-BVA-05 | INP-12 | Interest at minimum (5 %) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 5 % · 20 Yr | EMI ₹32,998 · Total Interest ₹29,19,469 · Total Payment ₹79,19,469 · handle at left end | P1 | Y |
| TC-BVA-06 | INP-12 | Interest at min + step (5.25 %) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 5.25 % · 20 Yr | EMI ₹33,692 · Total Interest ₹30,86,130 · Total Payment ₹80,86,130 | P1 | Y |
| TC-BVA-07 | INP-12 | Interest at max − step (19.75 %) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 19.75 % · 20 Yr | EMI ₹83,961 · Total Interest ₹1,51,50,673 · Total Payment ₹2,01,50,673 | P1 | Y |
| TC-BVA-08 | INP-12 | Interest at maximum (20 %) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 20 % · 20 Yr | EMI ₹84,941 · Total Interest ₹1,53,85,895 · Total Payment ₹2,03,85,895 · handle at right end | P1 | Y |
| TC-BVA-09 | INP-12, CALC-07 | Tenure at minimum via slider (0 Yr) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 9 % · 0 Yr (slider Home key) | EMI ₹0 · totals ₹0 · no NaN / Infinity / blank — or tenure clamps to a documented minimum with correct EMI | P2 | Y |
| TC-BVA-10 | INP-12 | Tenure at min + step (0.5 Yr = 6 months) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 9 % · 0.5 Yr | EMI ₹8,55,345 · Total Interest ₹1,32,067 · Total Payment ₹51,32,067 | P1 | Y |
| TC-BVA-11 | INP-12 | Tenure at max − step (29.5 Yr) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 9 % · 29.5 Yr | EMI ₹40,366 · Total Interest ₹92,89,539 · Total Payment ₹1,42,89,539 | P1 | Y |
| TC-BVA-12 | INP-12 | Tenure at maximum (30 Yr) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 9 % · 30 Yr | EMI ₹40,231 · Total Interest ₹94,83,207 · Total Payment ₹1,44,83,207 · handle at right end | P1 | Y |
| TC-BVA-13 | INP-12 | Tenure 1 month (Mo mode) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 9 % · 1 Mo | EMI ₹50,37,500 · Total Interest ₹37,500 · Total Payment ₹50,37,500 · EMI = P × (1 + r) | P2 | Y |
| TC-BVA-14 | INP-12 | Tenure 360 months (Mo mode max) | Set the boundary value via slider (keyboard End/Home or arrows) or by typing → Read inputs and outputs | 50L · 9 % · 360 Mo | EMI ₹40,231 · Total Interest ₹94,83,207 · Total Payment ₹1,44,83,207 · same as 30 Yr | P2 | Y |

## Negative

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-NEG-01 | INP-11 | Amount: letters are rejected | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | abc | Field reverts to last valid value or shows validation · Never NaN, Infinity, blank or negative EMI (observed: becomes 0, EMI ₹0) | P1 | Y |
| TC-NEG-02 | INP-11 | Amount: negative value is not silently converted | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | -500000 | Value rejected or error shown · must NOT silently calculate for 5,00,000 (Q-02; observed: minus sign dropped) | P2 | Y |
| TC-NEG-03 | INP-11 | Amount: empty field on blur | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | (empty) | Field reverts to last valid value or 0 · Never NaN, Infinity, blank or negative EMI | P1 | Y |
| TC-NEG-04 | INP-11, CALC-01 | Amount: typed above slider maximum | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 2,50,00,000 | Either clamped to 2,00,00,000 or accepted with correct EMI (₹2,24,931) · slider at right end · behaviour per Q-01 | P2 | Y |
| TC-NEG-05 | INP-11 | Amount: very large pasted number | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 99999999999999999999 | Rejected or clamped · Never NaN, Infinity, blank or negative EMI · no layout overflow of output boxes | P2 | Y |
| TC-NEG-06 | INP-11 | Amount: symbols / scientific notation | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 5,00,000₹@ · 1e7 | Parsed consistently (5,00,000 / 1,00,00,000) or rejected · Never NaN, Infinity, blank or negative EMI | P3 | Y |
| TC-NEG-07 | INP-11 | Interest: zero | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 0 | No divide-by-zero · reverts, clamps to 5 or shows error · Never NaN, Infinity, blank or negative EMI (observed: reverts to 9) | P1 | Y |
| TC-NEG-08 | INP-11 | Interest: below and above slider range | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 3 · 25 | Clamped to 5 / 20 or calculated correctly (₹27,730 / ₹1,04,911) · consistent with amount rule (Q-01, Q-03) | P2 | Y |
| TC-NEG-09 | INP-11 | Interest: malformed decimal / letters | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 9..5 · abc | Rejected or reverted · Never NaN, Infinity, blank or negative EMI | P2 | Y |
| TC-NEG-10 | INP-11, CALC-07 | Tenure: zero typed | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 0 | No Infinity / divide-by-zero · Never NaN, Infinity, blank or negative EMI (observed: becomes 1 Yr; validation should match interest field — Q-03) | P1 | Y |
| TC-NEG-11 | INP-11 | Tenure: above slider maximum | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 35 | Clamped to 30 or calculated correctly (₹39,200) · slider at right end (Q-01) | P2 | Y |
| TC-NEG-12 | INP-11 | Tenure: decimal months in Mo mode | Click the field, select all → Type / paste the value → Press Tab → Read field, slider and outputs | 6.5 (Mo) | Rounded to whole months or rejected · Never NaN, Infinity, blank or negative EMI | P3 | Y |
| TC-NEG-13 | CALC-04 | Rapid slider movement leaves no stale results | Drag each slider quickly back and forth 10 times → Release at 75L / 7.5 / 25 → Read outputs | D6 | Final outputs equal the oracle for the final position: EMI ₹55,424 · Total Interest ₹91,27,302 · Total Payment ₹1,66,27,302 | P2 | Y |

## UI / UX

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-UI-01 | OUT-01, INP-04 | Currency uses ₹ and Indian digit grouping, no decimals | Check amount box, 3 outputs, table cells | D1, D3 | e.g. 50,00,000 · ₹1,07,96,711 · ₹12,03,13,345 · no paise decimals anywhere | P2 | Y |
| TC-UI-02 | INP-04 | Labels, units and slider tick labels are present and readable | Inspect each input row | — | Labels 'Home Loan Amount', 'Interest Rate', 'Loan Tenure' · ₹, %, Yr/Mo units · ticks 0…200L, 5…20, 0…30 | P3 | N |
| TC-UI-03 | OUT-03 | Pie legend names and colours match slices | Inspect pie chart and legend | D1 | 'Principal Loan Amount' and 'Total Interest' · legend colour = slice colour · % labels visible | P3 | N |
| TC-UI-04 | NFR-02 | Mobile 375 px layout has no horizontal scroll | Set viewport 375×812 → Scroll the calculator → Check scrollWidth vs innerWidth | D1 | No horizontal scroll · inputs, sliders, outputs, chart and table readable without overlap | P2 | Y |
| TC-UI-05 | NFR-02 | Tablet 768 px and desktop 1280 px layouts | Set viewport 768×1024, then 1280×720 → Inspect calculator | D1 | Inputs and outputs aligned · charts fit container · no clipped text | P2 | Y |
| TC-UI-06 | NFR-02 | Calculator panel visual snapshot | Screenshot the calculator panel (ads masked) → Compare with baseline | D1 | Pixel diff ratio ≤ 2 % vs committed per-browser baseline | P3 | Y |
| TC-UI-07 | NFR-04 | Outputs update within 500 ms of an input change | Mark time → Type a new amount and Tab → Wait for EMI text change | 1,00,00,000 | EMI text changes ≤ 500 ms after blur | P3 | Y |
| TC-UI-08 | NFR-05 | Calculator usable within 5 s of navigation | Navigate with ads blocked → Measure until EMI and chart rendered | — | EMI visible and chart rendered ≤ 5 s on broadband | P3 | Y |
| TC-UI-09 | SCH-07 | Year expand control is discoverable and toggles | Inspect year rows → Click (+), then click again | D1 | (+) icon visible on each year · switches to (−) when expanded · collapses on second click | P3 | N |

## Accessibility

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-A11Y-01 | NFR-03 | axe scan of calculator has no critical / serious issues | Run AxeBuilder on #emicalculator with wcag2a + wcag2aa tags | — | 0 violations with impact critical or serious (others listed in report) | P2 | Y |
| TC-A11Y-02 | NFR-03 | Keyboard Tab order reaches every control logically | Tab from the tabs bar through the form | — | Order: tabs → amount box → amount slider → interest box → interest slider → tenure box → Yr/Mo → tenure slider → outputs/downloads | P2 | Y |
| TC-A11Y-03 | NFR-03, INP-02, INP-05, INP-08 | Sliders operable with arrow / Home / End keys | Focus each slider handle → Press →, ←, Home, End | — | Value changes by one step per arrow · Home = min, End = max · text box and outputs update | P2 | Y |
| TC-A11Y-04 | NFR-03 | Visible focus indicator on all controls | Tab through controls → Observe focus ring | — | Every focused control has a visible indicator (WCAG 2.4.7) | P3 | N |
| TC-A11Y-05 | NFR-03 | Inputs and sliders expose accessible names and values | Inspect accessibility tree (screen reader / Playwright snapshot) | — | Text boxes labelled · slider handles have role=slider with aria-valuenow / min / max or equivalent label | P2 | Y |
| TC-A11Y-06 | NFR-03 | Colour contrast of text and chart labels | Check contrast of outputs, slider ticks, pie % labels | — | Text ≥ 4.5:1, large text / graphics ≥ 3:1 (WCAG 1.4.3 / 1.4.11) | P3 | N |

## Compatibility

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-CMP-01 | NFR-01 | Core flow works on Chromium | Run smoke + D1 calculation + chart↔table + Excel download in this project | Desktop Chrome 1280×720 | EMI ₹44,986 · Total Interest ₹57,96,711 · Total Payment ₹1,07,96,711 · chart = table · Excel downloads | P2 | Y |
| TC-CMP-02 | NFR-01 | Core flow works on Firefox | Run smoke + D1 calculation + chart↔table + Excel download in this project | Desktop Firefox 1280×720 | EMI ₹44,986 · Total Interest ₹57,96,711 · Total Payment ₹1,07,96,711 · chart = table · Excel downloads | P2 | Y |
| TC-CMP-03 | NFR-01 | Core flow works on WebKit | Run smoke + D1 calculation + chart↔table + Excel download in this project | Desktop Safari 1280×720 | EMI ₹44,986 · Total Interest ₹57,96,711 · Total Payment ₹1,07,96,711 · chart = table · Excel downloads | P2 | Y |
| TC-CMP-04 | NFR-01, NFR-02 | Core flow works on Mobile | Run smoke + D1 calculation + chart↔table + Excel download in this project | Pixel 7 + iPhone 14 emulation | EMI ₹44,986 · Total Interest ₹57,96,711 · Total Payment ₹1,07,96,711 · chart = table · Excel downloads · sliders usable by touch | P2 | Y |

## Regression / CI

| TC-ID | REQ | Title | Steps | Data | Expected | Pri | Auto |
|---|---|---|---|---|---|---|---|
| TC-REG-01 | NFR-06, CALC-01 | Formula oracle unit tests pass before UI tests | Run npx playwright test tests/unit → Check oracle against known values | D1 anchor + published values | emi(50L, 9, 240) = 44,986.30 · totals 1,07,96,711 / 57,96,711 · last schedule balance 0 · all unit tests green | P1 | Y |
| TC-REG-02 | NFR-06 | Tagged @regression suite covers all P1 calculation, chart, schedule and export cases | Run npx playwright test --grep @regression --list → Compare list with P1 cases of types CAL, CHT, SCH, EXP, BVA → Run the suite | — | Every P1 CAL / CHT / SCH / EXP / BVA case is in the list · suite passes (or failures are logged product defects) | P1 | Y |
| TC-REG-03 | NFR-07 | GitHub Actions runs the suite and publishes the report to GitHub Pages | Push to main (or use Run workflow / wait for the 05:00 PM NPT weekday schedule) → Open the Actions tab, check the 'Playwright Tests' run → Open the GitHub Pages URL and the playwright-report artifact | — | Triggers on push, weekday schedule and manual run · runs in the Playwright container matching package.json · BASE_URL / BLOCK_ADS from repo secrets · HTML report uploaded as artifact and published to GitHub Pages | P2 | Y |

## Traceability check

All 52 requirements map to at least one test case; all 30 P1 requirements map to at least one automated case. The full RTM is on the `RTM` sheet of the workbook.
