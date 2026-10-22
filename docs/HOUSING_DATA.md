# Housing references — checked 2026-09-13

## Osaka dormitory planning override — checked 2026-10-22

The automatic journey calculator now uses **¥40,000/month** for Osaka dormitories,
regardless of the chosen school, instead of borrowing ISI's ¥100,000 starting
price. This is an editorial planning proxy, **not a measured average across Osaka
dormitories and not a quote or availability guarantee for the selected school**.
It uses the ¥40,000 Kinki student-housing reference in [JASSO's 2023 survey](https://www.studyinjapan.go.jp/en/life/accomodation/),
which covers student housing generally, not just dormitories. Separate generic
utilities, entry-cost and deposit allowances remain explicitly labelled estimates.

Published local examples checked for context (not averaged or assumed available):

- [JASSO Osaka Japanese Language Education Center](https://www.jasso.go.jp/en/ryugaku/jlec/ojlec/life/dormitory.html): ¥26,000/month, restricted to its own eligible students; Wi-Fi and electricity are extra.
- [GK Japanese Language School](https://www.gk-jls.com/%E8%A4%87%E8%A3%BD-%E5%85%A5%E5%AD%A6%E6%A1%88%E5%86%85): ¥30,000/month plus utilities; confirm eligibility and places with the school.
- [obm student accommodation](https://obm.ac.jp/international/student/life.html): ¥29,000–37,000/month for the listed long-term room; internet included, other charges separate.

The ISI example in `housing-data.js` remains a truthful operator example; only the
automatic Osaka dormitory scenario is overridden. Apartments, share houses,
other cities, route dates and course durations are unchanged. Reopening a saved
route recalculates the housing estimate from its answers rather than trusting
the old saved total. RU/EN/JP all label this as a planning estimate.

## Original catalogue snapshot

This is a manually checked editorial snapshot, not a live search feed. No listing
photos or descriptions are copied. No availability is promised. RU/EN/JP share
the same numeric source data in `assets/js/housing-data.js`.

## Evidence and coverage

- [JASSO / Study in Japan](https://www.studyinjapan.go.jp/en/life/accomodation/):
  2023 privately financed international-student survey, regional average housing
  expenses. Tokyo 57,000; Hokkaido 34,000; Tohoku 26,000; Kanto 51,000; Chubu 30,000;
  Kinki 40,000; Chugoku 26,000; Kyushu 29,000 yen/month. Region mappings are explicitly
  shown, not described as a housing-type or current city tariff. Okinawa is not
  silently assigned a Kyushu figure. Unrecognized locations get no statistic.
- [Tokyo/Shinjuku — HOME’S](https://www.homes.co.jp/chintai/tokyo/shinjuku-city/price/):
  1R 129,100 and 1K 132,000. Only Shinjuku, not all Tokyo. HOME’S methodology uses
  its own historic listing model, primarily within a 10-minute station walk,
  excluding management and parking. The displayed pair is two layout averages.
- [Kyoto — CHINTAI](https://www.chintai.net/kyoto/area/26100/rent/1r/):
  published ward averages for 1R span 42,500 (Ukyo) to 68,800 (Shimogyo).
- [Fukuoka — CHINTAI](https://www.chintai.net/fukuoka/area/40130/rent/1r/):
  1R ward averages span 47,500 (Nishi) to 76,500 (Chuo).
- [Sapporo — CHINTAI](https://www.chintai.net/hokkaido/area/01100/rent/1r/):
  available 1R ward averages span 27,000 (Kiyota) to 40,000 (Kita).
  CHINTAI defaults to buildings no older than 20 years, excluding management and
  parking. These are min/max **ward averages**, not listing price extrema.
- [Osaka — Yahoo! Real Estate](https://realestate.yahoo.co.jp/rent/search/06/27/271/theme/152/):
  displayed average 1R listing rent 63,000 yen/month. No invented uncertainty range.
- [Okinawa/Naha — HOME’S](https://www.homes.co.jp/chintai/okinawa/naha-city/price/):
  1R 57,800 and 1K 68,600. Explicitly Naha, not all Okinawa; same HOME’S scope above.
- [BORDERLESS HOUSE Kyoto-Kinugasa](https://www.borderless-house.com/jp/sharehouse/kyoto_kinugasa/):
  room 2K-1, private room, 64,000 rent + 13,000 utilities/internet. Occupied at check.
- [BORDERLESS HOUSE Kikukawa1](https://borderless-house.com/jp/sharehouse/kikukawa/):
  room 2A-1, private room, 65,000 rent + 13,000 utilities/internet. Occupied at check.
  [Operator eligibility](https://borderless-house.com/jp/contact/): single individuals
  aged 18–35, minimum one month; room-specific restrictions must be rechecked.
  No universal confirmed initial fee is claimed: operator pages conflict. The
  optional planning scenario below identifies which FAQ example it uses.
- [ISI accommodation](https://www.isi-education.com/school/accommodation/):
  displayed starting rates Tokyo 55,000, Kyoto 53,000, Osaka 100,000, Nagano 32,000.
  These are lower bounds across room categories, not single-room quotes or city
  averages. No automatic upper-bound selection; no fixed multi-year contract is
  inferred. Examples from ISI are not applied as another school's accommodation.

## Search resources

[Oakhouse](https://www.oakhouse.jp/eng) and
[Sakura House](https://www.sakura-house.com/) are operator search sites;
[Real Estate Japan Kyoto](https://realestate.co.jp/en/rent/kyoto) is a listing portal.
Links are filtered by the checked areas. A resource is not a guarantee of each
listing, eligibility, price, or availability. Source links open with noopener and
noreferrer. Viewing this feature sends no requests to these providers.

## Calculation and integration

- Optional calculator: `(rent + utilities + management) × months + one-off fees + deposit`.
  First month is already included. Refundable deposit counts once in cash needed;
  no future refund is assumed. Renewal/exit fees must be entered in one-off costs.
- Unknown fields remain unknown, never automatically zero. The result is marked
  as a partial subtotal until all required fields are entered. 1–72 months,
  nonnegative whole-yen inputs, and valid zero amounts are supported.
- Course duration and city are reused from the route; a housing view cannot switch
  the selected route to a different city. The account view is read-only with a
  link back to the existing route editor.
- Applying requires an explicit rent-replacement confirmation and updates only
  housing type, monthly rent and a validated source ID. It does not overwrite
  utilities, mixed relocation costs, existing tasks, savings, or tuition.
  The interface explains where to include remaining costs without double counting.
- The normal Save to account action persists the route. No new DB tables, mail
  delivery, automatic account writes or background scrapers are introduced.
- After 90 days the source is flagged for rechecking and numeric auto-prefill is
  disabled. Manually recheck before editing the dataset's date; never bump the
  date solely because a deployment runs.

## Known coverage limits

City-level apartment references exist for the six destinations above. Other
catalogue cities have regional statistics where available. Share-house examples
currently cover Tokyo and Kyoto; ISI dormitory examples cover four campus cities.
Missing examples are shown explicitly and can be replaced by a user's quote.
This is not representative nationwide rent research, a vacancy checker, legal
advice, or a binding landlord payment schedule.

## Verification — 2026-09-13

- Full automated suite: 194 passed; syntax check: 43 JavaScript files.
- In-app Chromium checks at 320, 390 and 1440 px: housing panels, RU/EN/JP copy,
  light/dark surfaces, confirmation and cancellation, totals and no horizontal
  overflow. This does not substitute for testing on a physical iPhone/Safari.
- Local fixture account: saved a Kyoto route with the confirmed rent, reloaded
  the account and checked city, duration, housing type and source display.
  No production account data, mail settings or database schema was changed.

## Automatic journey housing — added 2026-10-22

`journey-housing.js` derives housing cities, dates and durations from the chosen
route, including language school → further study → work. There is no independent
residence-city selector. Users choose a housing type; the optional post-study
buffer defaults to three months. College and university use standard planning
scenarios of 24 and 48 months, not a claim about every programme.

The next study stage automatically suggests the first April on or after the
language period ends. This follows subsequent first-stage date/duration edits.
An explicitly changed intake is retained. The post-study buffer starts when the
last study stage ends. Missing dates remain unknown; no present-day substitution.

Housing projections use an applicable operator example (including labelled
starting prices), otherwise the JASSO 2023 regional reference, or the national
¥41,000 fallback. Editorial multipliers are dorm 1, share 1.2, apartment 1.6,
rounded up to ¥1,000. These are **not market statistics by housing type**.
Existing fee/utility planning scenarios below supply midpoint assumptions.
Apartment renewal is an explicit allowance of one rent + ¥15,000 after each
completed 24 months if staying longer. Each stage assumes a new tenancy.
Dorm availability and maximum tenancy must be confirmed separately.

Housing total = monthly rent/utilities/management × months + one-off fees +
deposit + renewals. The move-in amount includes month one but is a **subset** of
that total. Deposits are cash requirements, not assumed refunds. Tuition, food,
health cover and flights are not included in the housing-only card.

The full journey projects these housing amounts into the existing study models:
rent includes management, the old ¥8,000 utility allowance is replaced (or the
explicit utilities category is replaced), not added twice. First-stage setup
is replaced with housing setup/renewal. Second/work setup and moving are added
once. Legacy manual housing amounts remain stored but are not used in the new
scenario; the UI explains this. Legacy second-stage transition extras are not
counted until confirmed/edited as exams/documents only (`transitionScope: exams`),
excluding the separately calculated move. They remain unknown, not zero, before
that confirmation. A compact housing-price snapshot is saved with the report.

Moving assumptions were reviewed against
[SUUMO's own single-person moving comparison](https://hikkoshi.suumo.jp/soba/type_tanshin/)
on 2026-10-22. The page gives normal/peak-season averages by distance and load,
not guaranteed limits. Our rounded budget is ¥50–60k within a neighbouring-city
group, ¥100–115k otherwise; February–April or an unknown month uses the higher
value. Passenger travel is an additional editorial allowance of ¥5k/¥30k.
Same city means zero **intercity** shipping/travel, not guaranteed free local
moving. Islands, load, special services, local moving, internet installation and
exit fees need separate quotations. No operator's advertised minimum is treated
as a guaranteed total or ceiling. Future inflation is not projected.

## Additional-cost scenarios — added 2026-09-13

The standalone housing calculator uses these explicitly **planning assumptions**, not city-level statistics or
confirmed bills. No assumptions overwrite a saved route. The UI shows ranges and
an optional button fills only blank calculator fields with their midpoints.
User-entered values (including zero) are preserved. Only rent can transfer to the
route using the existing confirmation. Estimated calculator totals keep an ≈ label.

### Apartment scenario

- [JASSO's national chart](https://www.studyinjapan.go.jp/en/life/cost-of-living/)
  shows utilities of ¥8,000 in the 2023 student survey. The figure was visually
  verified in its linked chart `en/entry-img/living_cost2.png`.
- [SoftBank](https://www.softbank.jp/en/internet/) shows apartment 1Gbps basic
  internet at ¥4,180, with a ¥330 increase announced for December 2026; equipment,
  installation and contract conditions are separate. This is an operator example,
  not an endorsement or an average.
- Our rounded utilities+internet scenario is ¥12–18k: ¥8k base, ¥4–6k internet,
  and ¥0–4k seasonal reserve. It is not a confidence interval or a maximum.
- [HOME’S management guide](https://www.homes.co.jp/cont/money/money_00205/)
  gives 5–10% of rent as a reference. The model uses that range, allowing manual 0
  where already included. Water included in management must not be added twice.
- [HOME’S initial-cost examples](https://www.homes.co.jp/cont/rent/rent_01089/)
  distinguish deposit, key money, advance rent, agent, insurance and keys.
  Our scenario chooses key money = 1 rent, agent = 1.1 rents, **our guarantor reserve**
  = 0.5–1 rent, insurance+keys = ¥25–40k and **our essentials reserve** = ¥50–100k.
  Fees therefore equal 2.6–3.1 rents + ¥75–140k. These chosen assumptions are not
  universally required. Deposit is a separate 1–2 rent reserve; zero-deposit
  listings exist. No advance rent is inside the fee figure.

### Furnished share-house and dormitory scenarios

- Share-house model uses the Japan FAQ on the checked
  [Kyoto-Kinugasa page](https://www.borderless-house.com/jp/sharehouse/kyoto_kinugasa/):
  ¥45k initial charges + optional ¥12k bedding. ¥13k utilities/internet is the room
  example; no separate monthly management or refundable deposit is budgeted in
  this scenario. Other operator pages conflict, so **zero is a stated assumption,
  not a verified exemption**. Do not confuse the page's Korea/Taiwan fees with Japan.
  Other share houses use this only as a clearly identified comparison scenario.
- Dormitory model references [ISI Tokyo's 2026/27 table](https://www.isi-education.com/application/fee/accommodation-fee-tokyo):
  entrance+facilities+cleaning total ¥80–90k. This does **not** become a tariff for
  Kyoto, Osaka, Nagano or a different school. ISI Tokyo includes utilities/internet;
  our generic dorm scenario spans ¥0–18k in case the selected school bills them
  separately. Monthly management is not added separately. A 0–1 rent deposit
  reserve is our assumption, not a sourced school requirement. Dorm rent is still
  required from the user when the catalogue only has a starting rate or wrong school.

Each scenario shows the monthly range, first-month-plus-fees/deposit reserve and
whole-stay range using one selected rent amount explicitly displayed above them.
Deposit and first month appear once in the whole-stay total. Only monthly charges
scale with duration. This does not simulate a landlord's billing calendar.
Flights, food, transport, a separate move, internet installation, renewals and
possible exit extras are excluded; users must add them to their main budget.
No automatic city-specific or winter uplift is invented.

Additional-cost verification: 197 automated tests passed. The new ranges, empty-field
fill action, preserved manual values, estimate labels and RU/EN/JP wrapping were
checked in Chromium at 320px; the existing route rent did not change on fill.
