# School comparison: evidence and illustrative budgets

Checked 2026-09-06. Campus-scoped profiles live in `assets/js/school-profiles.js`.
Profiles currently cover ISI Kyoto, ARC Kyoto and Kyoto Minsai only. Missing data
for another school means **not documented**, never “not offered”. Every condition
has a source URL, check date, and RU/EN/JP text. A check date does not confirm future
intakes, eligibility, accommodation availability, or a final invoice.

## Primary sources

- [ISI 2027 long-term manual](https://sm.isi-education.com/en/long/): Kyoto course lengths,
  requirements, 2027/28 admission deadlines, housing for April 2027–March 2028.
  Existing fee calculation remains in `school-fees.js`, with its own applicability checks.
- [ARC 2027 entrance procedure](https://japanese.arc-academy.net/en/wp-content/uploads/sites/3/2026/07/admission-procedure-202607-en.pdf):
  Kyoto academic/culture programmes, course-specific A1/A2 requirements, application
  planning lead time. [Kyoto accommodation page](https://arc.ac.jp/Kyoto/en/accommodation/)
  supports housing types; no generic apartment rental price is invented.
- [Minsai admission document, 2025 edition, Group A](https://kyotominsai.co.jp/s/2025A_202504-sakm.pdf):
  course schedules and historic cost tables on pages 5–6. Linked by the school's current
  [downloads page](https://kyotominsai.co.jp/documents-download). **No confirmed future
  validity range**; comparison labels amounts as reference, never a current tariff.
  [Minsai FAQ](https://kyotominsai.co.jp/long-term-program-faqs) supports basic language
  requirements, indicative room rents and six-month minimum before moving out.
  Documents and eligibility differ by applicant; do not infer nationality from site language.
- [JASSO / Study in Japan](https://www.studyinjapan.go.jp/en/life/cost-of-living/): 2023
  survey's national monthly total ¥105,000, rent ¥41,000 (Tokyo ¥57,000). Other living
  expenses are derived as ¥105,000 − ¥41,000 = ¥64,000, not a new survey estimate.

## Comparison budget

All compared schools use the same city, duration, arrival month and **editable household
expense scenario**. School dormitory prices are information, not silently substituted
for the user's rent. Actual rent, initial charges and utility inclusion need checking.

Use existing route amounts when present, including explicit zero. Otherwise show labelled
examples: JASSO-based rent/living; flights ¥100,000; documents/setup ¥150,000; reserve 15%.
Flight/setup/reserve defaults are editorial assumptions, **not sourced market quotes**.
Fields can be replaced; empty, negative, fractional, oversized values or reserves over
100% suppress the full total and prevent transfer. Unknown school fees never become zero.

Formula: school fees + (rent + non-rent living) × months + flights + setup;
then add the rounded-up percentage reserve. No assumed earnings, scholarships or personal
savings are deducted. This is a whole-stay spending plan, not a visa funding requirement
or a school's payment schedule. Setup and living descriptions list omitted categories
to check and explicitly warn against double counting.

### Minsai reference calculation

Only historic academic courses are costed: April 24 months, July 21, October 18,
January 15; advanced April 12 months is explicitly **not a beginner course**.
2025 first-year table ¥987,000 plus the published remaining-period sums (¥828,000 /
¥622,350 / ¥417,000 / ¥209,850 respectively), not repeated entry fees. The advanced
12-month table is ¥979,500. The January column's erroneous course title in the fee
table is resolved against the course overview and 3-month amounts; no 21-month January
programme is offered in the comparison.

Subtract ¥18,000/year national health insurance from the school-fee component, since
it belongs in non-rent living expenses. Student insurance remains in the fee package.
Reference tuition therefore totals ¥1,779,000 / ¥1,577,850 / ¥1,377,000 / ¥1,174,350,
or ¥961,500 for advanced 12 months. The UI explains this exclusion. Fees may differ
for other document groups, revised materials, payment plans, and new intakes.

Reference prices are comparison-only: selecting Minsai copies the school and household
expenses but leaves tuition empty, with a visible request for the current full invoice.
It never silently marks a historic amount as official or inherits another school's tuition.

## State and validation

School selections and comparison overrides are temporary in-memory state, retained
across language changes and cleared on city changes/restart. Editing a corresponding
route expense replaces a comparison override. Choosing a school explicitly transfers
household expenses and, where supported, the exact official programme to the route.
Account writes still require the existing Save action. No authentication/server/schema
changes were needed.

Tests cover evidence scope/localisation, reference arithmetic and unsupported schedules,
whole-stay totals, missing/invalid/zero costs, language switching, transfer to the route,
and no silent reference-tuition transfer. No browser visual QA was performed for this change.
