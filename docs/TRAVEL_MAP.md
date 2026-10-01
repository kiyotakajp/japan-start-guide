# Travel map (2026-10-01)

The travel page now reuses the study/opportunity map's locally hosted Leaflet 1.9.4 and Natural Earth geography. `/map-assets/leaflet.js`, `leaflet.css` and `geography.json` remain behind the whole-site maintenance gate. There are no OSM tile requests, external map keys, or proxy workarounds. At the owner's request, corner attribution is disabled; source and licence links are retained in a collapsed disclosure below the map. Geography licensing and source provenance remain in `server/owner-map/assets/SOURCES.json` and `LEAFLET-LICENSE.txt`.

`assets/js/travel-map.js` provides the route explorer around the existing `travel.js` state. The catalogue remains the sole route source: 14 routes, 10 mapped destinations. Photos reuse existing local travel assets. No account data, saved city statuses or saved custom places are migrated or deleted.

## Behaviour

- Routes and theme filters on the left; map in the centre; photo itinerary on the right.
- On mobile, filters and a horizontally scrollable route list precede the map, followed by the itinerary.
- Choosing a route uses the existing budget selector, polyline and numbered stops.
- Clicking a stop focuses its location without clearing the selected route. Sights expand inline without changing planning mode.
- The budget action explicitly selects that itinerary even if the calculator was subsequently changed.
- The day-plan action reveals the existing detailed route card, including when a filter excluded it.
- Existing `?route=...` links open the map and select the actual itinerary; legacy detail cards remain available below.
- Geography failures show an accessible message and explicit retry. The route/list UI continues to work; no alternative external tile service is contacted.
- RU, EN, JP and light/dark modes are supported. Natural Earth is an overview, not street navigation: the UI states that lines are schematic city order, not actual rail/road routes.

## Verification

- `node scripts/check-js.js`: 70 scripts.
- `node --test`: 351 tests, including four new travel-map integration tests using the actual vendored Leaflet in JSDOM. Covers local geography, image assets, routes, filters, budget, city focus, inline sights, preservation of saved places, deep links, languages, theme changes, load failure/retry.
- The site-access tests additionally cover the travel explorer scripts/styles and local Leaflet under maintenance, for both guests and existing non-owner sessions.
- Local Comet browser: desktop route map and whole-Japan view, mobile emulation at 400 × 790. No OSM tiles or missing marker-image errors. Guest `/api/auth/me` 401 is expected; a blocked Perplexity-injected font belongs to the browser, not the site's map.

The default site access remains **owner-only**. Do not reopen as part of deploying this feature; reopening requires a new explicit owner instruction.
