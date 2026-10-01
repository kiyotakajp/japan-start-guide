# Regional work guidance

This module is implemented in `frontend/work/` (React + TypeScript). The planner uses it through the existing `JSGRouteLanguages` island bridge. No new server route, account authority or maintenance exception was added.

## Evidence and editorial scope

Nine profiles, checked 2026-10-01: Tokyo, Aichi (Nagoya anchor), Kanagawa (Yokohama anchor), Fukuoka city, Kyoto city, Osaka city, Kumamoto prefecture, Sapporo city and Hiroshima prefecture. Each record in `regions.ts` contains its primary-source URL, geographic scope, paraphrased industry evidence, a practical caveat and the source's reporting-period qualification.

These are **industry descriptions**, mostly JETRO/local-government investment materials, not vacancy counts, placement outcomes, salaries or foreign-worker eligibility. Source check dates are not statistical observation dates. The Sapporo source contains FY2023 revenue, which we do not display as current market size. We do not infer English-language recruitment from company presence. Age/nationality are not used for ranking or exclusion.

Website/app development, data/AI, embedded software, automotive/mechanical work, robotics and electronics/semiconductors are distinguished. Game/animation and biotech/pharmaceutical profiles are separate. Hospitality, care, construction and other fields deliberately return an evidence-gap message until a comparable source-backed dataset exists; the map does not portray this as no jobs.

Order is editorial, with an explicitly chosen city first only when it matches. General software starts with Tokyo/Fukuoka/Sapporo; this is **not a measured ranking**. Only three cards are initially shown, with more available. The chosen city is not removed if filters later stop matching it. Map points without profiles remain visible as unknown.

## State and budget

- Direct work: `answers.workPlan.regions = {field, specialty}`; `workPlan.city` stores the work-city anchor. Changes clear only the housing quote when the city actually changes. Flight, dates, personal funds and other inputs stay intact.
- Work after study: `answers.careerPlan.regions`; `careerPlan.city` is independent of the school/campus city. The study calculation is never replaced with a work estimate.
- Work with language-school preparation: the future work preference is stored in `workPlan`, while `studyPlan` is unchanged. No combined total is invented.
- Existing account metadata stores these validated small preferences with the route. Legacy snapshots default to undecided.
- Housing examples in the route reuse `JSGHousingData.get()`, not a second rental dataset. They are dated apartment examples, not regional averages or the whole cost of living. Kumamoto is an allowed destination **without** a fabricated rent or borrowed student statistic. Salary and vacancy totals are intentionally absent.
- The map receives no financial/language/education profile through query parameters. Public work URLs contain only mode, field, specialty and a validated map city.
- A map choice creates a seven-day pending suggestion in `jsg.work-region-choice.v1`. Returning to the route requires an explicit apply action. It does not replace a draft or write to the account. Browser storage failures leave the current route usable.

## UI and maintenance

RU/EN/JP, shared light/dark tokens, keyboard-focus styles, 44px primary controls, wrapping labels and mobile stacked cards. The work map reuses local Natural Earth geometry and Leaflet; it never requests OSM tiles. Source credits remain available. The existing map-access session check applies to both modes.

React owns regional card DOM. Legacy currency/reading decorators must skip `[data-work-regions-root]`; conversions use the existing explicit `jsg:convert-yen` event.

The compact presentation uses two-column icon choices, secondary fields behind a disclosure, and local city thumbnails with concise industry tags. Full evidence, caveats, source dates and photo credits remain in each card's details. Restoring a secondary field reveals its group. `visuals.tsx` reuses the site's existing images (including the Commons attribution from `server/owner-map/assets/photos.js`); failed images fall back to an icon without hiding actions. These display labels do not change region matching.

Before revising a profile, verify the linked source, worksite geography and the actual occupation mapping; record the new check date only after verification. New wage/vacancy data requires its observation period, geographic unit, population/coverage and occupation classification. Do not merge unrelated surveys into a numerical job-success score.

## Verification

`pnpm verify` includes model, React UI, URL/filter/map/session handling and legacy-planner integration tests. The integration tests cover account round-trip, RU/EN/JP changes, housing invalidation, school/career separation, language-school preparation, pending-map confirmation and converter coexistence. DOM tests do not replace a real mobile/desktop visual review.
