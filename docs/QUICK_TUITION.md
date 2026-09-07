# Instant tuition lookup

Updated 2026-09-07: the standalone calculator was removed at the owner's request.
Visitors choose a goal and complete its questionnaire; tuition appears only inside
the resulting study settings after choosing a school. It is a **reference price lookup**, not an admission
recommendation, current invoice, or whole-stay budget.

`JSGTuitionEstimate.receipt` is displayed after school selection in the
detailed study settings. The receipt does not change tuition, savings or saved accounts.
Detailed official pricing retains its strict course/date validation. If a school/date/
duration change leaves exactly one valid official programme, the detailed picker chooses
it instead of keeping an incompatible first option (notably ARC Kyoto, 12 months).
Explicit manual programme selections are still respected. Existing manual invoices
survive language changes and restoration.

## Data logic

- ISI 12 months uses its **published first-year** tuition, materials and facility rates
  plus one application/admission charge. A visible warning says that this does not
  establish a standalone one-year course. Other lengths reuse the existing fee model
  at documented intake dates. No input arrival date is invented or saved.
- ARC uses the exact course totals including book examples. Kyoto 12 months maps to
  the culture course; 18 to academic. Where more than one programme applies, the
  receipt gives the lowest-to-highest documented amount, not a hidden recommendation.
- Minsai 12 months shows ¥987,000 from the **2025 first-year** table. It does not
  recommend the advanced one-year programme to a beginner. Longer academic terms
  use the reference model's published total. Unlike the detailed comparison's net
  school-fee component, this receipt includes the table's national health insurance;
  the visible explanation prevents treating that difference as a conflicting quote.
- Unknown school/campus/length combinations remain unknown, with the school's link.
  Never parse legacy prose into a price or substitute another school's fee.

Sources were rechecked 2026-09-06:

- [ISI official manual](https://sm.isi-education.com/en/long/), first-year fee table and course schedules.
- [ARC 2027 procedure](https://japanese.arc-academy.net/en/wp-content/uploads/sites/3/2026/07/admission-procedure-202607-en.pdf), Kyoto fees and book examples.
- [Minsai 2025 document](https://kyotominsai.co.jp/s/2025A_202504-sakm.pdf), pages 5–6.

Every priced receipt links directly to the school fee source, displays its source
check date and coverage/edition, and asks the visitor to verify current fees before
applying/paying. Housing, food, flights and setup are explicitly excluded.

## Navigation and state

Language-school details in `move.html` include an estimate link carrying the stable
school ID and selected city (or the single known city). Multi-city schools without a
chosen city ask for the city; no Tokyo campus is silently selected for Kyoto visitors.
Only catalogue-valid IDs/cities and supported durations are accepted from URL parameters.
Links now target `#routeApp`. Legacy `#quickTuition` links still open the goal selector,
not another panel. A valid requested school is applied only after the visitor completes
a compatible language-preparation route and chooses a matching city. URL preferences
never override another goal, city, an account restore, or later edits. There is no
separate set of quick-calculator fields or competing state.

Regression tests cover 12/18/24-month arithmetic, ranges, unknown values, source links,
first-year versus full-course labels, RU/EN/JP, no account writes, URL validation, and
automatic ARC programme selection. Existing route, account and security tests are retained.
