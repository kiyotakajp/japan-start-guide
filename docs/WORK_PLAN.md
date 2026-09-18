# Work-route cash planning

The direct work route (without an opted-in language school) now has three screens:
work requirements, moving costs, and a saved plan. The existing work guide remains
the source for route/field explanations and job-search links. No visa eligibility
decision, vacancy feed, job guarantee, salary forecast or HSP points calculator is added.

## Budget scope

- One adult; family costs need a separate estimate. Three months is an editable
  planning default, not an immigration requirement or predicted job-search time.
- Existing `housing-data.js` listing examples provide rent ranges. These are
  location-specific snapshots, NOT worker statistics or city-wide averages.
- The existing housing planning model supplies utilities, management, move-in
  costs and deposit. Student dorms are never substituted for worker housing.
- Rent and recurring costs are multiplied by 1–12 selected months. Deposit and
  setup are included once. Initial rent is not duplicated. Deposits require cash
  up front and are not assumed to be refunded.
- Editable site assumptions: food/daily expenses ¥45,000/month, local transport
  ¥10,000/month, contingency ¥100,000. These are not survey results.
- Flight, preparation and personally funded tax/insurance/pension payments remain
  unknown until entered; explicit zero is distinct from unknown. Tuition is not
  included. Future salary or speculative employer compensation is never deducted.
- Manual employer housing starts blank. City/type changes clear manual housing
  quotes; unrelated flight/preparation entries are retained.

The account stores input metadata through the existing owned saved-item API.
Displayed estimates are recalculated, never trusted from a saved total. Six stable
task keys include the work route and SSW field; importing again preserves completion.
Savings goals are only prefilled after an explicit click and only for complete costs.

## Source checks, 2026-09-18

Reviewed official sources to retain the existing guide's distinctions:
- ISA: https://www.ssw.go.jp/en/about/step/
- JETRO: https://www.jetro.go.jp/en/invest/setting_up/section2/page4.html
- MOFA: https://www.mofa.go.jp/j_info/visit/visa/long/visa1.html

This does not change the guide's existing per-notice review date or claim to refresh
all sectors or housing snapshots. Housing sources and snapshot dates are shown in
the calculator. Requirements must be verified with ISA, the consulate and employer.
