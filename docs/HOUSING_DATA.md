# Housing references — checked 2026-09-13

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
  No global initial fee is used: different official pages showed different figures.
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
