# Institution editorial data

`assets/js/institution-data.js` covers the current catalogue's 17 language schools and 16 universities. Colleges are intentionally unchanged. IDs refer to original catalogue indexes, not sorted positions: do not reorder the catalogue without migrating IDs.

Each factual field has Russian, English and Japanese text, an official source URL and a checked date. The source edition is separate from the checked date. A recently checked old PDF is still an old tariff; a provisional new tariff is still provisional.

## Pricing boundaries

- The strict, intake-aware `school-fees.js` engine remains authoritative for its supported programmes. Editorial data never creates a confirmed invoice or silently writes tuition into a saved plan.
- `tuition-estimate.js` first uses the existing fee models, then exact editorial duration rows. These are clearly labelled reference estimates. A 12-month amount can be the first year of a longer programme, not a separately available one-year course.
- Published semester/week prices remain semester/week prices. Do not annualize Kudan/Coto weekly packages or convert KCP's USD semester package into a yen visa-course invoice. TCJ's international-student page does not supply a complete verified visa-course tariff; do not substitute resident-class fees.
- New course rows do not validate future intake availability. Where provided, `starts` is documentation for the published course, not authority to accept a future visa application.
- Continuation-rate projections (Yoshida) and provisional schedules (Naganuma) are labelled in visible fee text.
- University examples are undergraduate first-year costs for the named faculty/category. Do not multiply them by degree length, reuse them for graduate degrees, or assume that a faculty operates at every listed city. For multi-campus faculty examples without a verified campus mapping, only the labelled fee text is shown, not an automatic campus quote.
- No unawarded scholarship or prospective part-time income is deducted. Exam fees, insurance and other exclusions are described per institution. National insurance in Minsai's headline table must not be counted twice in the detailed budget.
- Missing requirements, deadlines or housing figures are shown as needing confirmation, without a fabricated checked source. Existing Kyoto-specific conditions stay confined to Kyoto.

## Updating

Open the official source, verify the applicable cohort, campus, programme, duration, inclusions and application dates, then update each affected language and numeric row together. If the source cannot support a number, remove that numeric row rather than replace it with another school's price. Replace the source URL when a new edition supersedes it; do not merely advance the checked date.

The profile is displayed in catalogue details, school comparison, and the selected-school tuition receipt. Details are collapsed initially. Unit/DOM tests cover catalogue coverage, language completeness, unknown values, campus isolation and first-year/full-course separation.
